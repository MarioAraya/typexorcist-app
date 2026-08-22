import { test, expect } from "@playwright/test";

/**
 * Auth network calls are mocked so this test never touches the real Supabase
 * project — deterministic, and doesn't depend on that project's RLS grants
 * or email-confirmation setting.
 */
const FAKE_USER_ID = "11111111-1111-1111-1111-111111111111";
const FAKE_EMAIL = "e2e@example.com";

function fakeSession() {
  return {
    access_token: "fake-access-token",
    refresh_token: "fake-refresh-token",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: {
      id: FAKE_USER_ID,
      email: FAKE_EMAIL,
      aud: "authenticated",
      role: "authenticated",
      app_metadata: {},
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  };
}

test("iniciar sesión vuelve al home y muestra el email de la cuenta", async ({ page }) => {
  let signInCalled = false;

  await page.route("**/auth/v1/token**", async (route) => {
    signInCalled = true;
    await route.fulfill({ json: fakeSession() });
  });

  // syncOnLogin() queries user_state right after sign-in — stub it so the
  // test doesn't depend on the real table's grants/RLS being set up yet.
  await page.route("**/rest/v1/user_state**", async (route) => {
    if (route.request().method() === "HEAD") {
      await route.fulfill({ status: 200, headers: { "content-range": "*/0" }, body: "" });
    } else {
      await route.fulfill({ json: [] });
    }
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Touch-typing-training" })).toBeVisible();

  await page.getByRole("button", { name: "Configuración" }).click();
  await expect(page.getByText("Cuenta", { exact: true })).toBeVisible();

  await page.getByPlaceholder("email").fill(FAKE_EMAIL);
  await page.getByPlaceholder("contraseña").fill("password123");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  // Regression check: login used to leave the user stranded on Settings.
  await expect(page.getByRole("heading", { name: "Touch-typing-training" })).toBeVisible();
  await expect(page.getByText(FAKE_EMAIL)).toBeVisible();
  expect(signInCalled).toBe(true);
});
