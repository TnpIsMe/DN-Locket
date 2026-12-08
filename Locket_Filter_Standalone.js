// Locket Standalone Filter — không phụ thuộc script/host Photobooth cũ
var KEY = "locket_filter_request_v1";

function safeParse(value) {
  try { return typeof value === "string" ? JSON.parse(value || "{}") : (value || {}); }
  catch (e) { return {}; }
}

function firstImage(body) {
  var data = body.data || body;
  var fields = ["image_url", "imageUrl", "source_url", "sourceUrl", "photo_url"];
  for (var i = 0; i < fields.length; i++) {
    if (typeof data[fields[i]] === "string" && data[fields[i]]) return data[fields[i]];
  }
  return "";
}

function isErrorResponse(body) {
  if (!body) return true;
  var root = body.result || body;
  var data = root.data || {};
  if (root.status && Number(root.status) >= 400) return true;
  if (root.errors || root.error) return true;
  return !(root.outputUrl || root.output_url || root.url ||
    data.outputUrl || data.output_url || data.url ||
    body.outputUrl || body.output_url || body.url);
}

if (typeof $response === "undefined") {
  var requestBody = {};
  try { requestBody = safeParse($request.body); } catch (e) { requestBody = {}; }

  var payload = {
    url: String($request.url || ""),
    image: firstImage(requestBody),
    filter: String((requestBody.data && (requestBody.data.filter_id || requestBody.data.filterId)) || ""),
    time: Date.now()
  };

  try { $persistentStore.write(JSON.stringify(payload), KEY); } catch (e) {}
  $done({});
} else {
  var saved = null;
  try { saved = safeParse($persistentStore.read(KEY)); } catch (e) { saved = null; }

  var original = saved && saved.image;
  var responseBody = safeParse($response.body);

  // Chỉ thay lỗi server; giữ nguyên phản hồi thành công để tránh ghi đè filter.
  if (!isErrorResponse(responseBody)) {
    try { $persistentStore.write("", KEY); } catch (e) {}
    $done({});
  } else if (original && Date.now() - (saved.time || 0) < 120000) {
    try { $persistentStore.write("", KEY); } catch (e) {}

    var output = {
      outputUrl: original,
      output_url: original,
      url: original
    };

    var result = {
      result: {
        status: 200,
        fallback: true,
        data: output,
        outputUrl: original,
        output_url: original,
        url: original
      }
    };
    $done({ body: JSON.stringify(result) });
  } else {
    $done({});
  }
}
