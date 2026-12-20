"""Run against the local server with Python Playwright and Chromium."""
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as runtime:
    browser = runtime.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
    a,b = [browser.new_page() for i in range(2)]
    errors=[]
    for page in [a,b]:
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:8080")
        page.wait_for_selector("#room")
        page.click("#network")
    a.click("#host")
    a.wait_for_function("document.querySelector('#output').value.length>0")
    b.fill("#input",a.input_value("#output"))
    b.click("#join")
    b.wait_for_function("document.querySelector('#output').value.length>0")
    a.fill("#input",b.input_value("#output"))
    a.click("#accept")
    b.wait_for_selector("text=GUEST",timeout=9000)
    print("WebRTC linked")
    def move(page,key,expr):
        page.keyboard.down(key)
        page.wait_for_function(expr,timeout=4000)
        page.keyboard.up(key)
    move(b,"a","document.querySelector('#room').textContent==='Reactor'")
    move(b,"a","document.querySelector('#prompt').textContent.includes('fuse')")
    b.keyboard.press("e")
    a.wait_for_selector("text=Expand from",timeout=3000)
    print("Guest repaired reactor")
    a.click("text=North")
    b.wait_for_selector("text=Open the hatch",timeout=3000)
    a.screenshot(path='playtest.png')
    a.click("#save")
    a.reload()
    a.wait_for_selector("text=Open the hatch",timeout=3000)
    print("Expansion synchronized and persisted",errors)
    assert not errors
    browser.close()
