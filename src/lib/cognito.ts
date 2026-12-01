import "server-only";

import crypto from "crypto";

const REGION =
  process.env.COGNITO_REGION ||
  process.env.NEXT_PUBLIC_COGNITO_REGION ||
  "ap-southeast-2";

const USER_POOL_ID =
  process.env.COGNITO_USER_POOL_ID ||
  process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID ||
  "ap-southeast-2_deKQ9pQXY";

const CLIENT_ID =
  process.env.COGNITO_CLIENT_ID ||
  process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID ||
  "5kb2n0a6tom7a71p75juhsutep";

const CLIENT_SECRET = process.env.COGNITO_CLIENT_SECRET || "";

function secretHash(username: string): string | undefined {
  if (!CLIENT_SECRET) return undefined;
  return crypto
    .createHmac("sha256", CLIENT_SECRET)
    .update(`${username}${CLIENT_ID}`)
    .digest("base64");
}

const COGNITO_ENDPOINT = `https://cognito-idp.${REGION}.amazonaws.com/`;
const ISSUER = `https://cognito-idp.${REGION}.amazonaws.com/${USER_POOL_ID}`;
const JWKS_URL = `${ISSUER}/.well-known/jwks.json`;

interface JWK {
  kid: string;
  alg: string;
  kty: string;
  e: string;
  n: string;
  use: string;
}

let jwksCache: JWK[] | null = null;
let jwksCachedAt = 0;

async function getJWKS(): Promise<JWK[]> {
  const now = Date.now();
  if (jwksCache && now - jwksCachedAt < 24 * 60 * 60 * 1000) {
    return jwksCache;
  }
  try {
    const res = await fetch(JWKS_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`Failed to fetch JWKS: ${res.statusText}`);
    const data = (await res.json()) as { keys: JWK[] };
    jwksCache = data.keys;
    jwksCachedAt = now;
    return jwksCache;
  } catch (err) {
    if (jwksCache) return jwksCache;
    throw err;
  }
}

async function callCognito(action: string, payload: Record<string, unknown>) {
  const res = await fetch(COGNITO_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": `AWSCognitoIdentityProviderService.${action}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const rawType = (data.__type as string) || (data.code as string) || "CognitoError";
    const type = rawType.includes("#") ? rawType.split("#")[1] : rawType;
    const message = (data.message as string) || "Authentication request failed.";
    const error = new Error(message);
    error.name = type;
    throw error;
  }
  return data;
}

export async function cognitoSignUp(
  email: string,
  password: string,
  username?: string,
) {
  const hash = secretHash(email);
  const data = await callCognito("SignUp", {
    ClientId: CLIENT_ID,
    Username: email,
    Password: password,
    ...(hash ? { SecretHash: hash } : {}),
    UserAttributes: [
      { Name: "email", Value: email },
    ],
  });

  return {
    userSub: data.UserSub as string,
    userConfirmed: data.UserConfirmed as boolean,
  };
}

export async function cognitoConfirmSignUp(email: string, code: string) {
  const hash = secretHash(email);
  return await callCognito("ConfirmSignUp", {
    ClientId: CLIENT_ID,
    Username: email,
    ConfirmationCode: code,
    ...(hash ? { SecretHash: hash } : {}),
  });
}

export async function cognitoSignIn(email: string, password: string) {
  const hash = secretHash(email);
  const data = await callCognito("InitiateAuth", {
    ClientId: CLIENT_ID,
    AuthFlow: "USER_PASSWORD_AUTH",
    AuthParameters: {
      USERNAME: email,
      PASSWORD: password,
      ...(hash ? { SECRET_HASH: hash } : {}),
    },
  });

  const result = data.AuthenticationResult as {
    AccessToken: string;
    IdToken: string;
    RefreshToken?: string;
    ExpiresIn: number;
    TokenType: string;
  };

  return {
    accessToken: result.AccessToken,
    idToken: result.IdToken,
    refreshToken: result.RefreshToken,
    expiresIn: result.ExpiresIn,
  };
}

export async function cognitoForgotPassword(email: string) {
  const hash = secretHash(email);
  return await callCognito("ForgotPassword", {
    ClientId: CLIENT_ID,
    Username: email,
    ...(hash ? { SecretHash: hash } : {}),
  });
}

export async function cognitoConfirmForgotPassword(
  email: string,
  code: string,
  newPassword: string,
) {
  const hash = secretHash(email);
  return await callCognito("ConfirmForgotPassword", {
    ClientId: CLIENT_ID,
    Username: email,
    ConfirmationCode: code,
    Password: newPassword,
    ...(hash ? { SecretHash: hash } : {}),
  });
}

export async function cognitoResendConfirmationCode(email: string) {
  const hash = secretHash(email);
  return await callCognito("ResendConfirmationCode", {
    ClientId: CLIENT_ID,
    Username: email,
    ...(hash ? { SecretHash: hash } : {}),
  });
}

export interface DecodedCognitoToken {
  uid: string;
  email: string;
  username: string;
  email_verified: boolean;
}

export async function verifyCognitoToken(
  token: string,
): Promise<DecodedCognitoToken | null> {
  if (!token || typeof token !== "string") return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const header = JSON.parse(
      Buffer.from(headerB64, "base64url").toString("utf-8"),
    ) as { kid?: string; alg?: string };
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8"),
    ) as {
      sub?: string;
      email?: string;
      "cognito:username"?: string;
      preferred_username?: string;
      email_verified?: boolean;
      iss?: string;
      aud?: string;
      client_id?: string;
      exp?: number;
    };

    if (!header.kid || header.alg !== "RS256") return null;

    // Check expiration
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) return null;

    // Check issuer
    if (payload.iss !== ISSUER) return null;

    // Check client ID / audience
    if (payload.aud && payload.aud !== CLIENT_ID) return null;
    if (payload.client_id && payload.client_id !== CLIENT_ID) return null;

    // Find key and verify signature
    const keys = await getJWKS();
    const key = keys.find((k) => k.kid === header.kid);
    if (!key) return null;

    const publicKey = crypto.createPublicKey({
      key: key as unknown as crypto.JsonWebKey,
      format: "jwk",
    });
    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(`${headerB64}.${payloadB64}`);

    const isValid = verifier.verify(
      publicKey,
      Buffer.from(signatureB64, "base64url"),
    );
    if (!isValid) return null;

    const uid = payload.sub;
    if (!uid) return null;

    const email = payload.email ?? `${uid}@codearena.local`;
    const username =
      payload.preferred_username ||
      payload["cognito:username"] ||
      email.split("@")[0];

    return {
      uid,
      email,
      username,
      email_verified: payload.email_verified === true,
    };
  } catch (err) {
    console.warn("Cognito token verification error:", err);
    return null;
  }
}
