# SmartTools BD Visitor Analytics — Worker integration

The frontend and Admin UI call these endpoints:
- `POST /api/analytics/track`
- `GET /api/admin/analytics`

The D1 table `visitor_events` must already exist.

## 1) Add this helper near the top of the Worker

```js
function analyticsJson(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}
```

## 2) Add this POST route in fetch(), BEFORE the admin-auth gate

Place it after OPTIONS handling and before:
`if (path.startsWith("/api/admin/"))`

```js
if (path === "/api/analytics/track" && request.method === "POST") {
  try {
    const body = await request.json();
    const visitorId = String(body.visitor_id || "").trim();
    const eventType = String(body.event_type || "").trim();
    const pagePath = String(body.page_path || "/").trim().slice(0, 200) || "/";
    const itemId = body.item_id == null ? null : String(body.item_id).trim().slice(0, 80);

    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(visitorId)) {
      return analyticsJson({ success: false, message: "Invalid visitor ID" }, 400);
    }
    if (!["page_view", "heartbeat", "product_view"].includes(eventType)) {
      return analyticsJson({ success: false, message: "Invalid event type" }, 400);
    }

    await env.DB.prepare(
      "INSERT INTO visitor_events (visitor_id, event_type, page_path, item_id) VALUES (?, ?, ?, ?)"
    ).bind(visitorId, eventType, pagePath, itemId).run();

    return analyticsJson({ success: true });
  } catch (error) {
    return analyticsJson({ success: false, message: "Analytics event could not be saved" }, 500);
  }
}
```

## 3) Add this GET route inside the existing admin route handling

Place it after the existing admin-auth gate has successfully authorized the request, alongside the other `/api/admin/*` routes.

```js
if (path === "/api/admin/analytics" && request.method === "GET") {
  try {
    const db = env.DB;
    const one = async (sql) => {
      const row = await db.prepare(sql).first();
      return Number(row?.value || 0);
    };
    const all = async (sql) => {
      const result = await db.prepare(sql).all();
      return result.results || [];
    };

    const totalVisits = await one(
      "SELECT COUNT(*) AS value FROM visitor_events WHERE event_type = 'page_view'"
    );
    const todayVisits = await one(
      "SELECT COUNT(*) AS value FROM visitor_events WHERE event_type = 'page_view' AND date(created_at, '+6 hours') = date('now', '+6 hours')"
    );
    const uniqueVisitors = await one(
      "SELECT COUNT(DISTINCT visitor_id) AS value FROM visitor_events"
    );
    const activeVisitors = await one(
      "SELECT COUNT(DISTINCT visitor_id) AS value FROM visitor_events WHERE created_at >= datetime('now', '-5 minutes')"
    );
    const productViews = await one(
      "SELECT COUNT(*) AS value FROM visitor_events WHERE event_type = 'product_view'"
    );

    const popularPages = await all(
      "SELECT page_path, COUNT(*) AS views FROM visitor_events WHERE event_type = 'page_view' GROUP BY page_path ORDER BY views DESC LIMIT 10"
    );
    const popularProducts = await all(
      "SELECT item_id, COUNT(*) AS views FROM visitor_events WHERE event_type = 'product_view' AND item_id IS NOT NULL GROUP BY item_id ORDER BY views DESC LIMIT 10"
    );
    const dailyTraffic = await all(
      "SELECT date(created_at, '+6 hours') AS day, COUNT(*) AS visits FROM visitor_events WHERE event_type = 'page_view' AND created_at >= datetime('now', '-30 days') GROUP BY day ORDER BY day DESC LIMIT 7"
    );
    const monthlyTraffic = await all(
      "SELECT strftime('%Y-%m', datetime(created_at, '+6 hours')) AS month, COUNT(*) AS visits FROM visitor_events WHERE event_type = 'page_view' AND created_at >= datetime('now', '-12 months') GROUP BY month ORDER BY month DESC LIMIT 12"
    );

    return analyticsJson({
      success: true,
      analytics: {
        total_visits: totalVisits,
        today_visits: todayVisits,
        unique_visitors: uniqueVisitors,
        active_visitors: activeVisitors,
        product_views: productViews,
        popular_pages: popularPages,
        popular_products: popularProducts,
        daily_traffic: dailyTraffic,
        monthly_traffic: monthlyTraffic
      }
    });
  } catch (error) {
    return analyticsJson({ success: false, message: "Analytics data could not be loaded" }, 500);
  }
}
```

## Privacy and behavior
- No IP address, name, email, phone, or user account ID is collected.
- The browser creates a random pseudonymous visitor ID and stores it locally.
- `page_view` counts visits; `heartbeat` is used only for the active visitor signal; `product_view` counts product-detail opens.
- The Admin endpoint must remain protected by the Worker's existing `requireAdmin` check.
- Bangladesh local date reporting uses UTC+6 in the SQL date expressions.
