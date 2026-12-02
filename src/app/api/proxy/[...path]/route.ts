import { NextRequest, NextResponse } from "next/server";

const BACKEND_BASE = (
  process.env.BACKEND_API_BASE ||
  process.env.NEXT_PUBLIC_API_BASE ||
  "https://api-staging.vistahub.bond"
).replace(/\/+$/, "");

// Staging cookies are issued with `Secure` (and may carry a backend Domain).
// When the dashboard itself is served over plain HTTP (e.g. a LAN/IP deploy),
// browsers drop Secure cookies, so strip those attributes before forwarding.
function rewriteSetCookieForClient(cookie: string, clientIsHttps: boolean): string {
  let out = cookie.replace(/;\s*domain=[^;]*/gi, "");
  if (!clientIsHttps) out = out.replace(/;\s*secure(?=;|$)/gi, "");
  return out;
}

// In-memory cookie store for server-to-server Sanctum session persistence
// This acts as a reliable fallback when browsers restrict cross-domain cookies
const serverCookieJar: Record<string, string> = {};

function getCookieString(): string {
  return Object.entries(serverCookieJar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function updateCookiesFromHeaders(setCookieHeaders: string[]) {
  for (const cookieStr of setCookieHeaders) {
    if (!cookieStr) continue;
    const [part] = cookieStr.split(";");
    const eqIdx = part.indexOf("=");
    if (eqIdx !== -1) {
      const key = part.slice(0, eqIdx).trim();
      const val = part.slice(eqIdx + 1).trim();
      serverCookieJar[key] = val;
    }
  }
}

async function handleProxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const targetPath = "/" + (path || []).join("/");
  const search = req.nextUrl.search;
  const targetUrl = `${BACKEND_BASE}${targetPath}${search}`;

  // Read cookies from client request
  const clientCookies = req.headers.get("cookie") || "";
  
  // Combine client cookies with our server cookie jar for maximum reliability
  const combinedCookies = [clientCookies, getCookieString()].filter(Boolean).join("; ");

  // Extract XSRF token from combined cookies if not explicitly provided
  let xsrfToken = req.headers.get("x-xsrf-token") || "";
  if (!xsrfToken && serverCookieJar["XSRF-TOKEN"]) {
    xsrfToken = decodeURIComponent(serverCookieJar["XSRF-TOKEN"]);
  }

  const forwardHeaders: Record<string, string> = {
    Accept: "application/json",
  };

  if (combinedCookies) {
    forwardHeaders["Cookie"] = combinedCookies;
  }
  if (xsrfToken) {
    forwardHeaders["X-XSRF-TOKEN"] = xsrfToken;
  }

  const contentType = req.headers.get("content-type");
  if (contentType) {
    forwardHeaders["Content-Type"] = contentType;
  }

  let body: BodyInit | undefined = undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    try {
      body = await req.text();
    } catch {
      // body empty or stream read error
    }
  }

  try {
    const res = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body,
      redirect: "manual",
    });

    // Capture set-cookie headers from backend
    const setCookieHeaders = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (setCookieHeaders.length > 0) {
      updateCookiesFromHeaders(setCookieHeaders);
    }

    const responseBody = await res.arrayBuffer();

    const response = new NextResponse(responseBody, {
      status: res.status,
      statusText: res.statusText,
    });

    // Forward content-type
    const resContentType = res.headers.get("content-type");
    if (resContentType) {
      response.headers.set("content-type", resContentType);
    }

    // Forward set-cookie headers to client
    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const clientIsHttps = (forwardedProto || req.nextUrl.protocol.replace(":", "")) === "https";
    for (const cookie of setCookieHeaders) {
      response.headers.append("set-cookie", rewriteSetCookieForClient(cookie, clientIsHttps));
    }

    return response;
  } catch (err: any) {
    console.error(`Proxy Error on ${targetUrl}:`, err);
    return NextResponse.json(
      { error: "Proxy connection to Vista Hub API failed", details: err.message },
      { status: 502 }
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
