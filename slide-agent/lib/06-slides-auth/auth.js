const { authenticate } = require("@google-cloud/local-auth");
const { google } = require("googleapis");
const path = require("path");
const fs = require("fs");

// Identify scope required to fetch, create and modify Slides presentations
const SCOPES = ["https://www.googleapis.com/auth/presentations"];

/**
 * Perform OAuth 2 authorization and obtain an authenticated client.
 * Using typical desktop client flows for a local tool.
 *
 * ADR 005 indicates final rendering is Google Slides API based.
 */
const TOKEN_PATH = path.join(__dirname, "../../res/user_token.json");

/**
 * Load a previously saved user login session from disk.
 */
async function loadSavedCredentialsIfExist() {
  try {
    const content = fs.readFileSync(TOKEN_PATH, "utf8");
    const credentials = JSON.parse(content);
    return google.auth.fromJSON(credentials);
  } catch (err) {
    return null;
  }
}

/**
 * Save user login tokens to disk for future use.
 */
async function saveCredentials(client) {
  const content = fs.readFileSync(
    path.join(__dirname, "../../res/credentials.json"),
    "utf8",
  );
  const keys = JSON.parse(content);
  const key = keys.installed || keys.web;
  const payload = JSON.stringify({
    type: "authorized_user",
    client_id: key.client_id,
    client_secret: key.client_secret,
    refresh_token: client.credentials.refresh_token,
  });
  fs.writeFileSync(TOKEN_PATH, payload);
}

/**
 * Perform OAuth 2 authorization and obtain an authenticated client.
 * TASK: Cache OAuth tokens locally for session persistence.
 */
async function authorize() {
  // 1. Try to load an existing token to skip the browser login
  const existingClient = await loadSavedCredentialsIfExist();
  if (existingClient) {
    console.log("[AUTH] Using cached session from user_token.json");
    return existingClient;
  }

  // 2. No token found, perform full browser flow
  let keyfilePath = path.join(__dirname, "../../res/credentials.json");
  if (!fs.existsSync(keyfilePath) && fs.existsSync(keyfilePath + ".json")) {
    keyfilePath = keyfilePath + ".json";
  }

  console.log(`[AUTH] Seeking credentials at: ${keyfilePath}`);
  if (!fs.existsSync(keyfilePath)) {
    throw new Error(
      `CRITICAL: Google credentials file NOT FOUND at: ${keyfilePath}`,
    );
  }

  try {
    console.log(
      "--- GOOGLE AUTHENTICATION: Check your browser for the login popup ---",
    );
    const authClient = await authenticate({
      scopes: SCOPES,
      keyfilePath,
    });

    // 3. Save the newly generated token for the next run
    if (authClient.credentials) {
      await saveCredentials(authClient);
      console.log(`[AUTH] Login successful. Session cached to: ${TOKEN_PATH}`);
    }

    return authClient;
  } catch (err) {
    console.error("[AUTH ERROR LOG]", err.message);
    throw new Error(`Google Slides Authentication Failed. MSG: ${err.message}`);
  }
}

/**
 * Checks connection by creating a minimal presentation (used to test auth connection context).
 */
async function testSlideConnection(auth) {
  const slides = google.slides({ version: "v1", auth });
  const presentation = await slides.presentations.create({
    requestBody: {
      title: "Feature Deployment Presentation [Test]",
    },
  });
  return presentation.data.presentationId;
}

module.exports = {
  authorize,
  testSlideConnection,
};
