local api_url = os.getenv("NEPHROCARE_API_URL") or "http://api:8080"
local shared_secret = os.getenv("ORTHANC_SHARED_SECRET") or ""

function OnStableStudy(studyId, tags, metadata, origin)
    local url = api_url .. "/api/v1/internal/orthanc/stable-study"
    local headers = {
        ["Content-Type"] = "application/json",
        ["shared-secret"] = shared_secret
    }
    local body = string.format('{"orthanc_id":"%s"}', studyId)

    local ok, response = pcall(HttpPost, url, body, headers)
    if not ok then
        print("[NephroCare] Failed to notify API for study " .. studyId .. ": " .. tostring(response))
    else
        print("[NephroCare] Notified API for study " .. studyId .. " -> " .. tostring(response))
    end
end