import { expect, test, type Page } from '@playwright/test';

async function getActiveSceneKeys(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as unknown as { __HOLD_POINT_HAVOC__?: { scene: { getScenes: (active?: boolean) => Array<{ scene: { key: string } }> } } }).__HOLD_POINT_HAVOC__;
    if (!game) return [];
    return game.scene.getScenes(true).map((s) => s.scene.key);
  });
}

async function getPlayerPosition(page: Page): Promise<{ x: number; y: number } | null> {
  return page.evaluate(() => {
    const game = (window as unknown as {
      __HOLD_POINT_HAVOC__?: {
        scene: {
          getScene: (key: string) => { playerCtrl?: { sprite: { x: number; y: number } } } | undefined;
        };
      };
    }).__HOLD_POINT_HAVOC__;
    const gs = game?.scene.getScene('GameScene');
    if (!gs?.playerCtrl) return null;
    return { x: gs.playerCtrl.sprite.x, y: gs.playerCtrl.sprite.y };
  });
}

test.describe('Hold Point Havoc E2E', () => {
  test('loads title screen, starts game, moves with keyboard, pauses, resumes, and restarts', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop keyboard flow');
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');
    await page.waitForSelector('canvas');

    await expect.poll(() => getActiveSceneKeys(page)).toContain('TitleScene');

    // Start game via Spacebar -> LevelIntroScene -> GameScene
    await page.keyboard.press('Space');
    await expect.poll(() => getActiveSceneKeys(page)).toContain('LevelIntroScene');

    await page.keyboard.press('Space');
    await expect.poll(() => getActiveSceneKeys(page)).toContain('GameScene');
    await expect.poll(() => getActiveSceneKeys(page)).toContain('HudScene');

    const startPos = await getPlayerPosition(page);
    expect(startPos).not.toBeNull();

    // Move right and jump
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(350);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);

    const movedPos = await getPlayerPosition(page);
    expect(movedPos).not.toBeNull();
    expect(movedPos!.x).toBeGreaterThan(startPos!.x + 15);

    // Pause and resume with Escape
    await page.keyboard.press('Escape');
    await expect.poll(() => getActiveSceneKeys(page)).toContain('PauseScene');

    await page.keyboard.press('Escape');
    await expect.poll(() => getActiveSceneKeys(page)).not.toContain('PauseScene');
    await expect.poll(() => getActiveSceneKeys(page)).toContain('GameScene');

    // Pause and restart via Restart button click on canvas
    await page.keyboard.press('Escape');
    await expect.poll(() => getActiveSceneKeys(page)).toContain('PauseScene');

    const canvas = page.locator('canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    // Restart button is centered horizontally at y=238 out of 540
    await page.mouse.click(box!.x + box!.width * 0.5, box!.y + box!.height * (238 / 540));
    await expect.poll(() => getActiveSceneKeys(page)).toContain('LevelIntroScene');

    expect(errors).toEqual([]);
  });

  test('supports mobile touch controls on Bazza-Pad', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile touch flow');
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.waitForSelector('canvas');
    await expect.poll(() => getActiveSceneKeys(page)).toContain('TitleScene');

    const canvas = page.locator('canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();

    // Tap "PRESS START, LEGEND" button (x=196/960, y=322/540)
    await page.touchscreen.tap(box!.x + box!.width * (196 / 960), box!.y + box!.height * (322 / 540));
    await expect.poll(() => getActiveSceneKeys(page)).toContain('LevelIntroScene');

    // Tap "START INSPECTION" button (x=480/960, y=434/540)
    await page.touchscreen.tap(box!.x + box!.width * 0.5, box!.y + box!.height * (434 / 540));
    await expect.poll(() => getActiveSceneKeys(page)).toContain('GameScene');

    const startPos = await getPlayerPosition(page);
    expect(startPos).not.toBeNull();

    // Tap & hold Right D-pad button (x=160/960, y=486/540) via pointer events
    const rightX = box!.x + box!.width * (160 / 960);
    const rightY = box!.y + box!.height * (486 / 540);
    await page.mouse.move(rightX, rightY);
    await page.mouse.down();
    await page.waitForTimeout(350);
    await page.mouse.up();

    const movedPos = await getPlayerPosition(page);
    expect(movedPos).not.toBeNull();
    expect(movedPos!.x).toBeGreaterThan(startPos!.x + 15);

    expect(errors).toEqual([]);
  });
});
