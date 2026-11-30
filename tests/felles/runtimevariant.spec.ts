import { expect, test, type Route } from '../fixtures.ts';

const svarJson = (route: Route, data: unknown) =>
    route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(data),
    });

test('beholder stillings-URL-en uten nye variantstier', async ({ page }) => {
    await page.route('**/api/deling-av-cv/**', (route) => svarJson(route, []));

    const svar = await page.goto('stilling');
    expect(svar?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/arbeid/stilling/stilling');
    await expect(
        page.getByRole('heading', { level: 1, name: /Jobbservice Mossby taxi søker to sjåfører/ })
    ).toBeVisible();

    for (const stiForNyVariant of ['intern/stilling', 'ekstern/stilling']) {
        const respons = await page.goto(stiForNyVariant);
        expect(respons?.status(), stiForNyVariant).toBe(404);
    }
});
