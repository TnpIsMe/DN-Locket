const mapping = {
  '%E8%BD%A6%E7%A5%A8%E7%A5%A8': ['vip+watch_vip'],
  'Locket': ['Gold']
};

var ua = "";
try {
  var headers = ($request && $request.headers) ? $request.headers : {};
  ua = headers["User-Agent"] || headers["user-agent"] || "";
} catch (e) { ua = ""; }

var obj = null;
try { obj = JSON.parse($response.body || "{}"); } catch (e) { obj = null; }
if (!obj || typeof obj !== "object") { $done({}); } else {
  obj.Attention = "Congratulations! Please do not sell or share it with others!";

  obj.subscriber = obj.subscriber && typeof obj.subscriber === "object"
    ? obj.subscriber
    : {};
  obj.subscriber.subscriptions = obj.subscriber.subscriptions && typeof obj.subscriber.subscriptions === "object"
    ? obj.subscriber.subscriptions
    : {};
  obj.subscriber.entitlements = obj.subscriber.entitlements && typeof obj.subscriber.entitlements === "object"
    ? obj.subscriber.entitlements
    : {};

  var locket02 = {
    is_sandbox: false,
    ownership_type: "PURCHASED",
    billing_issues_detected_at: null,
    period_type: "normal",
    expires_date: "9999-12-18T01:04:17Z",
    grace_period_expires_date: null,
    unsubscribe_detected_at: null,
    original_purchase_date: "3636-06-03T01:04:18Z",
    purchase_date: "3636-06-03T01:04:17Z",
    store: "app_store"
  };
  var locket01 = {
    grace_period_expires_date: null,
    purchase_date: "3636-06-03T01:04:17Z",
    product_identifier: "com.locket02.premium.yearly",
    expires_date: "9999-12-18T01:04:17Z"
  };

  var match = Object.keys(mapping).find(function (key) {
    return String(ua).includes(key);
  });

  if (match) {
    var entitlement = mapping[match][0];
    var productIdentifier = mapping[match][1];
    if (productIdentifier) {
      locket01.product_identifier = productIdentifier;
      obj.subscriber.subscriptions[productIdentifier] = locket02;
    } else {
      obj.subscriber.subscriptions["com.locket02.premium.yearly"] = locket02;
    }
    obj.subscriber.entitlements[entitlement] = locket01;
  } else {
    obj.subscriber.subscriptions["com.locket02.premium.yearly"] = locket02;
    obj.subscriber.entitlements.pro = locket01;
  }

  $done({ body: JSON.stringify(obj) });
}
