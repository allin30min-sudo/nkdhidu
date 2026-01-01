# Smart Adaptive Scraper for SastaEkCart
# Analyzes page structure first, then scrapes

import sys
import json
import time
import re

try:
    import undetected_chromedriver as uc
    UNDETECTED_AVAILABLE = True
except ImportError:
    from selenium import webdriver
    from selenium.webdriver.chrome.options import Options
    UNDETECTED_AVAILABLE = False

from selenium.webdriver.common.by import By

def setup_driver():
    """Setup Chrome WebDriver with MAXIMUM anti-detection"""
    
    if UNDETECTED_AVAILABLE:
        print("  [*] Using undetected-chromedriver (STEALTH MODE)")
        options = uc.ChromeOptions()
        options.add_argument('--headless=new')
        options.add_argument('--no-sandbox')
        options.add_argument('--disable-dev-shm-usage')
        
        driver = uc.Chrome(options=options, version_main=None)
        return driver
    else:
        print("  [!] WARNING: undetected-chromedriver not installed, using standard Selenium")
        print("  [!] Install it: pip install undetected-chromedriver")
        
        options = Options()
        options.add_argument('--disable-blink-features=AutomationControlled')
        options.add_experimental_option("excludeSwitches", ["enable-automation"])
        options.add_experimental_option('useAutomationExtension', False)
        options.add_argument('--disable-dev-shm-usage')
        options.add_argument('--no-sandbox')
        options.add_argument('--headless=new')
        options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
        
        driver = webdriver.Chrome(options=options)
        driver.execute_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined})")
        
        return driver

def analyze_page_structure(driver):
    """Analyze page to find correct selectors based on actual HTML"""
    print("  [*] Analyzing page structure...")
    
    selectors = {
        'product_card': None,
        'product_name': None,
        'product_price': None,
        'product_image': None
    }
    
    try:
        # Product cards use grid-column: span 6 (from actual HTML)
        cards = driver.find_elements(By.CSS_SELECTOR, "[style*='grid-column: span 6']")
        if cards:
            selectors['product_card'] = "[style*='grid-column: span 6']"
            print(f"    [+] Found {len(cards)} product cards (span 6)")
        else:
            # Fallback: try span 4
            cards = driver.find_elements(By.CSS_SELECTOR, "[style*='grid-column: span 4']")
            if cards:
                selectors['product_card'] = "[style*='grid-column: span 4']"
                print(f"    [+] Found {len(cards)} product cards (span 4)")
        
        # Product name: tw-text-300 tw-font-semibold tw-line-clamp-2
        names = driver.find_elements(By.CSS_SELECTOR, ".tw-text-300.tw-font-semibold.tw-line-clamp-2")
        if names:
            selectors['product_name'] = ".tw-text-300.tw-font-semibold.tw-line-clamp-2"
            print(f"    [+] Found name selector (exact match)")
        else:
            # Fallback
            names = driver.find_elements(By.CSS_SELECTOR, "[class*='tw-text-300'][class*='tw-font-semibold']")
            if names:
                selectors['product_name'] = "[class*='tw-text-300'][class*='tw-font-semibold']"
                print(f"    [+] Found name selector (fallback)")
        
        # Price: tw-text-200 tw-font-semibold (inside price container)
        prices = driver.find_elements(By.CSS_SELECTOR, ".tw-text-200.tw-font-semibold")
        if prices:
            selectors['product_price'] = ".tw-text-200.tw-font-semibold"
            print(f"    [+] Found price selector (exact match)")
        else:
            # Fallback
            prices = driver.find_elements(By.CSS_SELECTOR, "[class*='tw-text-200'][class*='tw-font-bold']")
            if prices:
                selectors['product_price'] = "[class*='tw-text-200'][class*='tw-font-bold']"
                print(f"    [+] Found price selector (fallback)")
        
        # Images from Grofers CDN
        selectors['product_image'] = "img[src*='cdn.grofers.com']"
        print(f"    [+] Using CDN image selector")
        
    except Exception as e:
        print(f"    [!] Analysis error: {e}")
    
    return selectors

def scrape_blinkit(query, pincode='400001'):
    """Smart Blinkit scraper with structure analysis"""
    print(f"\n[BLINKIT] Smart scraping for '{query}'...")
    products = []
    driver = None
    
    try:
        driver = setup_driver()
        
        # Navigate
        search_url = f"https://blinkit.com/s/?q={query}"
        print(f"  >> Loading: {search_url}")
        driver.get(search_url)
        
        # Wait for page load
        time.sleep(5)
        
        # Analyze structure
        selectors = analyze_page_structure(driver)
        
        if not selectors['product_card']:
            print("  [X] Could not identify product structure")
            return []
        
        # Extract products using discovered selectors
        print(f"  >> Extracting products...")
        
        cards = driver.find_elements(By.CSS_SELECTOR, selectors['product_card'])
        print(f"  Found {len(cards)} product cards")
        
        for idx, card in enumerate(cards):
            try:
                # Extract product ID from card's id attribute
                product_id = None
                try:
                    product_id = card.get_attribute('id')
                except:
                    pass
                
                # Extract name
                name = None
                try:
                    name_elem = card.find_element(By.CSS_SELECTOR, selectors['product_name'])
                    name = name_elem.text.strip()
                except:
                    pass
                
                # Extract price
                price = 0
                try:
                    price_elems = card.find_elements(By.CSS_SELECTOR, selectors['product_price'])
                    for p_elem in price_elems:
                        text = p_elem.text
                        if '₹' in text or 'Rs' in text:
                            price_match = re.search(r'[₹Rs]\s*(\d+)', text)
                            if price_match:
                                price = int(price_match.group(1))
                                break
                except:
                    pass
                
                # Extract image
                image = ''
                try:
                    # Try CDN selector first
                    img_elem = card.find_element(By.CSS_SELECTOR, selectors['product_image'])
                    image = img_elem.get_attribute('src') or img_elem.get_attribute('data-src') or ''
                except:
                    # Try any img tag in card
                    try:
                        img_elem = card.find_element(By.TAG_NAME, 'img')
                        image = img_elem.get_attribute('src') or img_elem.get_attribute('data-src') or ''
                    except:
                        pass
                
                # Fallback: Use placeholder if no image found
                if not image or image == '':
                    image = 'https://via.placeholder.com/300x300/e2e8f0/64748b?text=' + name.replace(' ', '+') if name else 'https://via.placeholder.com/300x300/e2e8f0/64748b?text=No+Image'
                
                # Generate real product URL using product ID
                product_url = ''
                if product_id and name:
                    # Create slug from name: "Aashirvaad Atta 10kg" -> "aashirvaad-atta-10kg"
                    slug = re.sub(r'[^\w\s-]', '', name.lower())
                    slug = re.sub(r'[-\s]+', '-', slug).strip('-')
                    product_url = f'https://blinkit.com/prn/{slug}/prid/{product_id}'
                
                if name and price > 0:
                    products.append({
                        'id': product_id or f'blinkit_{idx}_{int(time.time())}',
                        'name': name,
                        'price': price,
                        'image': image,
                        'delivery': '10 min',
                        'available': True,
                        'url': product_url  # Real product URL!
                    })
                    print(f"    [OK] {name} - Rs.{price}")
                    
            except Exception as e:
                print(f"  [!] Card {idx} error: {e}")
                continue
        
        print(f"\n  [SUCCESS] Extracted {len(products)} products")
        
        # Deduplicate: Keep only products with real IDs (not fake blinkit_X_timestamp)
        seen = {}
        deduplicated = []
        for p in products:
            # Prefer products with real IDs over fake ones
            if p['name'] not in seen:
                seen[p['name']] = p
                deduplicated.append(p)
            elif not p['id'].startswith('blinkit_'):
                # Replace fake ID product with real ID product
                seen[p['name']] = p
                deduplicated = [prod for prod in deduplicated if prod['name'] != p['name']]
                deduplicated.append(p)
        
        products = deduplicated
        print(f"  [DEDUPLICATED] {len(products)} unique products\n")
        
    except Exception as e:
        print(f"  [ERROR] Scraping error: {e}")
        
    finally:
        if driver:
            driver.quit()
    
    return products

if __name__ == "__main__":
    query = sys.argv[1] if len(sys.argv) > 1 else "milk"
    pincode = sys.argv[2] if len(sys.argv) > 2 else "110019"
    
    # Redirect all print statements to stderr for clean JSON output
    import sys
    original_stdout = sys.stdout
    sys.stdout = sys.stderr
    
    products = scrape_blinkit(query, pincode)
    
    # Restore stdout for JSON output only
    sys.stdout = original_stdout
    
    # Output only clean JSON to stdout
    print(json.dumps(products, indent=2, ensure_ascii=False))
