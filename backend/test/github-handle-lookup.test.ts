/**
 * The GitHub username lookup validates the handle before it reaches GitHub.
 *
 * A malformed handle sends no request (helper: not_found; route: 400), a
 * well-formed one is looked up at /users/<handle> and nothing else, and the 404
 * and 200 baselines still hold. GitHub is a local `Bun.serve()` reached through
 * NEMAR_GITHUB_API_URL; nothing here reaches api.github.com.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { authRoutes } from "../src/routes/auth";
import { validateGitHubUsername } from "../src/services/github";
import type { Bindings, Variables } from "../src/types/bindings";
import { freshDb, realD1 } from "./helpers/d1";

const OCTOCAT = { login: "octocat", id: 583231, name: "The Octocat" };

let server: ReturnType<typeof Bun.serve>;
let requests: string[];
/** Logins the stand-in resolves; anything else is a 404. */
let known: Set<string>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    fetch(req) {
      const path = new URL(req.url).pathname;
      requests.push(path);
      const login = path.match(/^\/users\/(.+)$/)?.[1];
      if (login && known.has(login)) {
        return new Response(JSON.stringify({ ...OCTOCAT, login }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    },
  });
  (globalThis as { NEMAR_GITHUB_API_URL?: string }).NEMAR_GITHUB_API_URL =
    `http://localhost:${server.port}`;
});

afterAll(() => {
  (globalThis as { NEMAR_GITHUB_API_URL?: string }).NEMAR_GITHUB_API_URL = undefined;
  server.stop(true);
});

beforeEach(() => {
  requests = [];
  known = new Set(["octocat", "o".repeat(39), "double--hyphen"]);
});

/** Values that are not GitHub logins. None may reach the network. */
const MALFORMED_HANDLES = [
  "../user",
  "a/b",
  "x?y",
  "%2e%2e",
  "..%2fuser",
  "o".repeat(40),
  "with space",
];

describe("validateGitHubUsername", () => {
  for (const handle of MALFORMED_HANDLES) {
    test(`${JSON.stringify(handle)} is not_found with no request`, async () => {
      expect(await validateGitHubUsername(handle, "tok")).toEqual({ status: "not_found" });
      expect(requests).toHaveLength(0);
    });
  }

  test("a 200 is found, at /users/<handle> only", async () => {
    const out = await validateGitHubUsername("octocat", "tok");
    expect(out.status).toBe("found");
    expect(requests).toEqual(["/users/octocat"]);
  });

  test("a 404 is not_found", async () => {
    expect(await validateGitHubUsername("ghost", "tok")).toEqual({ status: "not_found" });
    expect(requests).toEqual(["/users/ghost"]);
  });

  test("a 39-character handle is still looked up", async () => {
    const handle = "o".repeat(39);
    expect((await validateGitHubUsername(handle, "tok")).status).toBe("found");
    expect(requests).toEqual([`/users/${handle}`]);
  });

  test("a stored handle with a doubled hyphen is still looked up", async () => {
    expect((await validateGitHubUsername("double--hyphen", "tok")).status).toBe("found");
    expect(requests).toEqual(["/users/double--hyphen"]);
  });
});

describe("GET /auth/check-github", () => {
  const app = () => {
    const a = new Hono<{ Bindings: Bindings; Variables: Variables }>();
    a.route("/auth", authRoutes);
    return a;
  };
  const env = () =>
    ({
      DB: realD1(freshDb()),
      ENVIRONMENT: "test",
      GITHUB_ADMIN_PAT: "test-pat-never-used-against-a-real-host",
    }) as unknown as Bindings;

  for (const handle of [...MALFORMED_HANDLES, "-lead", "double--hyphen"]) {
    test(`a malformed handle ${JSON.stringify(handle)} is a 400 and sends nothing`, async () => {
      const res = await app().request(
        `/auth/check-github?username=${encodeURIComponent(handle)}`,
        {},
        env(),
      );
      expect(res.status).toBe(400);
      expect(requests).toHaveLength(0);
    });
  }

  test("an unencoded path-like value is a 400 and sends nothing", async () => {
    const res = await app().request("/auth/check-github?username=../user", {}, env());
    expect(res.status).toBe(400);
    expect(requests).toHaveLength(0);
  });

  test("a missing or blank handle is a 400 and sends nothing", async () => {
    for (const q of ["", "?username=", "?username=%20%20", "?username=@"]) {
      const res = await app().request(`/auth/check-github${q}`, {}, env());
      expect(res.status).toBe(400);
    }
    expect(requests).toHaveLength(0);
  });

  test("a known handle is valid, and a pasted @handle is looked up without the @", async () => {
    const res = await app().request("/auth/check-github?username=%40octocat", {}, env());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ valid: true, username: "octocat" });
    expect(requests).toEqual(["/users/octocat"]);
  });

  test("an unknown handle is valid:false", async () => {
    const res = await app().request("/auth/check-github?username=ghost", {}, env());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ valid: false });
  });
});
