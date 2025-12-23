
import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Authentication Flow', () => {

    test('should redirect to sign-in page when accessing root unauthenticated', async ({ page }) => {
        await page.goto(BASE_URL);
        await expect(page).toHaveURL(/\/auth\/signin/);
        await expect(page.getByText('Sign in to your account')).toBeVisible();
    });

    test('should navigate to Google login page when clicking Google button', async ({ page }) => {
        await page.goto(`${BASE_URL}/auth/signin`);

        // Click the "Continue with Google" button
        const googleButton = page.getByRole('button', { name: 'Continue with Google' });
        await expect(googleButton).toBeVisible();
        await googleButton.click();

        // Verify redirection to Google
        await page.waitForURL(/accounts\.google\.com/, { timeout: 10000 });
        // We don't log in because of MFA/Privacy, but we verify we reached Google.
        const url = page.url();
        expect(url).toContain('accounts.google.com');
    });

    test('should navigate to GitHub login page when clicking GitHub button', async ({ page }) => {
        await page.goto(`${BASE_URL}/auth/signin`);

        // Click the "Continue with GitHub" button
        const githubButton = page.getByRole('button', { name: 'Continue with GitHub' });
        await expect(githubButton).toBeVisible();
        await githubButton.click();

        // Verify redirection to GitHub
        await page.waitForURL(/github\.com/, { timeout: 10000 });
        const url = page.url();
        expect(url).toContain('github.com');
    });

});
