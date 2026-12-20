import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { expect, test } from '@playwright/test';

// The full user journey against the dev database from server/.env (database "jobtrackr").
// It wipes and re-seeds that database, and always leaves it seeded for demos.

// The root package isn't "type": "module", so Playwright compiles this file to CommonJS,
// where __dirname is available and import.meta is not.
const ROOT = path.resolve(__dirname, '..');
const SCREENSHOTS = path.join(ROOT, 'docs', 'screenshots');

function seedDatabase() {
  // Prints only the counts; the seed script never prints the connection string.
  execFileSync(process.execPath, [path.join(ROOT, 'server', 'scripts', 'seed.js')], {
    stdio: 'inherit',
  });
}

function daysAgoInputValue(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

// The number shown in a stats tile, e.g. statValue(page, 'Interview').
function statValue(page, label) {
  return page
    .getByRole('region', { name: 'Applications by status' })
    .locator('div')
    .filter({ has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) })
    .locator('dd');
}

const cards = (page) => page.getByRole('list', { name: 'Applications' }).getByRole('article');

const NEW_APP = {
  company: 'Acme Robotics',
  role: 'Senior Frontend Engineer',
};
const NEW_APP_NAME = `${NEW_APP.role} at ${NEW_APP.company}`;

test('job seeker manages applications end to end', async ({ page, request }) => {
  try {
    // 1. Start from the demo data.
    seedDatabase();

    // 2. Dashboard: stats and cards.
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your applications' })).toBeVisible();
    await expect(statValue(page, 'Total')).toHaveText('8');
    await expect(cards(page)).toHaveCount(8);
    await page.screenshot({ path: path.join(SCREENSHOTS, 'dashboard.png'), fullPage: true });

    // 3. Add application: submitting empty shows the client-side errors.
    await page.getByRole('link', { name: /add application/i }).click();
    await expect(page.getByRole('heading', { name: 'Add application' })).toBeVisible();
    await page.getByRole('button', { name: 'Save application' }).click();
    await expect(page.getByText('Company is required')).toBeVisible();
    await expect(page.getByText('Role is required')).toBeVisible();
    await expect(page.getByLabel('Company')).toBeFocused();
    await page.screenshot({ path: path.join(SCREENSHOTS, 'form-errors.png'), fullPage: true });

    // 4. Fill in valid data and save: back on the dashboard with the new card.
    await page.getByLabel('Company').fill(NEW_APP.company);
    await page.getByLabel('Role').fill(NEW_APP.role);
    await page.getByLabel('Status').selectOption('applied');
    await page.getByLabel('Applied date').fill(daysAgoInputValue(3));
    await page.getByLabel('Location').fill('Remote');
    await page.getByLabel('Salary').fill('2200000');
    await page.getByLabel('Job URL').fill('https://acme-robotics.example/careers/senior-frontend');
    await page.getByLabel('Notes').fill('Applied via LinkedIn. Recruiter: Priya.');
    await page.getByRole('button', { name: 'Save application' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toContainText(
      `Saved ${NEW_APP.role} at ${NEW_APP.company}.`,
    );
    await expect(page.getByRole('heading', { name: NEW_APP.role })).toBeVisible();
    await expect(statValue(page, 'Total')).toHaveText('9');

    // 5. Filter by status, then search by company.
    const statusFilter = page.getByLabel('Status', { exact: true });
    await statusFilter.selectOption('interview');
    await expect(cards(page)).toHaveCount(2);
    await statusFilter.selectOption('');
    await expect(cards(page)).toHaveCount(9);

    const search = page.getByRole('searchbox', { name: 'Search' });
    await search.fill('kestrel');
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Backend Developer (Node.js)' })).toBeVisible();
    await search.fill('');
    await expect(cards(page)).toHaveCount(9);

    // 6. Edit the new application.
    await page.getByRole('link', { name: `Edit ${NEW_APP_NAME}` }).click();
    await expect(page.getByRole('heading', { name: 'Edit application' })).toBeVisible();
    await expect(page.getByLabel('Company')).toHaveValue(NEW_APP.company);
    await expect(page.getByLabel('Applied date')).toHaveValue(daysAgoInputValue(3));
    await page.screenshot({ path: path.join(SCREENSHOTS, 'edit.png'), fullPage: true });
    await page.getByLabel('Notes').fill('Applied via LinkedIn. Recruiter call booked for Monday.');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('status').filter({ hasText: 'Changes saved.' })).toBeVisible();

    // 7. Quick status change from the card updates the stats.
    await expect(statValue(page, 'Interview')).toHaveText('2');
    await expect(statValue(page, 'Applied')).toHaveText('3');
    await page.getByLabel(`Status for ${NEW_APP_NAME}`).selectOption('interview');
    await expect(statValue(page, 'Interview')).toHaveText('3');
    await expect(statValue(page, 'Applied')).toHaveText('2');

    // 8. Delete with confirmation: Cancel first, then confirm.
    await page.getByRole('button', { name: `Delete ${NEW_APP_NAME}` }).click();
    const confirm = page.getByRole('group', { name: 'Confirm delete' });
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: NEW_APP.role })).toBeVisible();

    await page.getByRole('button', { name: `Delete ${NEW_APP_NAME}` }).click();
    await page.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(page.getByRole('heading', { name: NEW_APP.role })).toHaveCount(0);
    await expect(statValue(page, 'Total')).toHaveText('8');

    // 9. Delete the rest through the API, then the empty state.
    const listResponse = await request.get('/api/applications');
    expect(listResponse.ok()).toBe(true);
    const { data: remaining } = await listResponse.json();
    for (const application of remaining) {
      const response = await request.delete(`/api/applications/${application._id}`);
      expect(response.status()).toBe(204);
    }
    await page.reload();
    await expect(page.getByText('No applications yet.')).toBeVisible();
    await expect(statValue(page, 'Total')).toHaveText('0');
    await page.screenshot({ path: path.join(SCREENSHOTS, 'empty-state.png'), fullPage: true });
  } finally {
    // 10. Leave the dev database in a demo-ready state, even if a step failed.
    seedDatabase();
  }
});
