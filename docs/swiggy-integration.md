# Swiggy Food MCP Integration Guide

## Overview
NutriLens integrates with the official Swiggy Food MCP server (`https://mcp.swiggy.com/food`) using `@modelcontextprotocol/sdk` (`Client` + `StreamableHTTPClientTransport`) strictly on the server side.

Official references:
- Endpoint: `https://mcp.swiggy.com/food`
- Authentication Docs: `https://mcp.swiggy.com/builders/docs/start/authenticate/`
- Food Reference Docs: `https://mcp.swiggy.com/builders/docs/reference/food/`

## OAuth 2.1 + PKCE Flow (`SwiggyAuthManager`)
1. **Discovery**: Reads `/.well-known/oauth-authorization-server` and `/.well-known/oauth-protected-resource` from `https://mcp.swiggy.com`.
2. **Client Registration**: Uses Dynamic Client Registration (`POST https://mcp.swiggy.com/auth/register`, RFC 7591) if `SWIGGY_CLIENT_ID` is not set in `.env`.
3. **Authorization Start (`GET /api/swiggy/auth/start`)**: Generates cryptographically random `code_verifier`, `S256` `code_challenge`, and CSRF `state`, then returns the `https://mcp.swiggy.com/auth/authorize` URL.
4. **Callback (`GET /api/swiggy/auth/callback`)**: Validates `state`, exchanges `code` + `code_verifier` at `POST https://mcp.swiggy.com/auth/token`, and stores tokens strictly in server-side memory (never in browser storage).
5. **Token Refresh & Disconnect**: Proactively refreshes within 60 seconds of expiry (`grant_type=refresh_token`) and calls `POST /auth/logout` on disconnect.

## Supported & Inspected MCP Tools
- `get_addresses`
- `search_restaurants`
- `get_restaurant_menu`
- `search_menu`
- `get_food_cart`
- `update_food_cart`
- `flush_food_cart` (requires explicit confirmation)
- `fetch_food_coupons`
- `apply_food_coupon`

## Safety & Accuracy Guardrails
1. **No Real Orders**: `place_food_order`, `place_order`, `confirm_order`, and `create_payment` are explicitly blocked in `SwiggyMcpClient.callTool()`.
2. **Strict Nutrition Matching**: NutriLens **never** attaches sample nutrition values to live Swiggy menu items. Nutrition is only shown if there is a verified `swiggyRestaurantId` + `swiggyMenuItemId` recipe match; otherwise the UI displays `"Nutrition data not available for this live menu item."`.
3. **Honest Fallback**: When Swiggy is disconnected or unauthenticated, the application operates cleanly on `MockFoodService` and surfaces `"DEMO / SAMPLE DATA"`.
