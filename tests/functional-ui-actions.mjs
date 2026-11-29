// Shared functional entry: legacy home and the new Quick Start UI use the same final host action.
export async function enterHost(page,origin){
 await page.goto(origin);
 if(!await page.locator('#hostChoice').isVisible())await page.getByRole('button',{name:/^(Начать просмотр|Start watching|开始观看)$/i}).click();
 await page.locator('#hostChoice').click();await page.waitForURL(/\/r\//);await page.locator('#room').waitFor();
}

export async function openSourceDialog(page){
 const dialog=page.locator('#sourceDialog');
 if(!await dialog.evaluate(el=>el.open)){await dialog.waitFor({state:'hidden'});for(const id of ['chooseVideo','pickSource'])if(await page.locator('#'+id).isVisible()){await page.locator('#'+id).click();break;}}
 await dialog.waitFor();
}
export async function closeInitialSourceDialog(page){
 if(await page.locator('#sourceDialog').evaluate(el=>el.open))await page.keyboard.press('Escape');
 await page.locator('#sourceDialog').waitFor({state:'hidden'});
}
