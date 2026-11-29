export async function selectLanguage(page,value){
 await page.locator('#language .locale-trigger').click();
 await page.getByRole('option',{name:{ru:'Русский',en:'English',zh:'中文'}[value],exact:true}).click();
 await page.waitForFunction(value=>document.documentElement.lang===value&&document.querySelector('#language .locale-trigger').innerText.trim()===({ru:'RU',en:'EN',zh:'中文'}[value]),value);
}
