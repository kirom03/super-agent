import os
import json
import httpx
from pathlib import Path
from typing import Dict, Any, List, Optional
import webbrowser
from bs4 import BeautifulSoup
from core.config import SANDBOX_DIR

def _search_bing(query: str, max_results: int = 5) -> List[Dict[str, str]]:
    """Searches Bing directly without API keys (reliable in Indonesia / unblocked)."""
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7"
    }
    with httpx.Client(timeout=8.0, follow_redirects=True, headers=headers) as client:
        resp = client.get(f"https://www.bing.com/search?q={query}")
        if resp.status_code != 200:
            return []
        soup = BeautifulSoup(resp.text, "html.parser")
        items = []
        for li in soup.find_all("li", class_="b_algo"):
            h2 = li.find("h2")
            p = li.find("p")
            if h2 and h2.find("a"):
                a = h2.find("a")
                title = a.get_text(strip=True)
                url = a.get("href", "")
                snippet = p.get_text(strip=True) if p else ""
                if title and url:
                    items.append({"title": title, "url": url, "snippet": snippet})
            if len(items) >= max_results:
                break
        return items

def _search_ddg(query: str, max_results: int = 5) -> List[Dict[str, str]]:
    """Searches DuckDuckGo / DDGS."""
    try:
        from ddgs import DDGS
    except ImportError:
        try:
            from duckduckgo_search import DDGS
        except ImportError:
            return []

    results = []
    with DDGS() as ddgs:
        for r in ddgs.text(query, max_results=max_results):
            results.append({
                "title": r.get("title", ""),
                "url": r.get("href") or r.get("link", ""),
                "snippet": r.get("body") or r.get("snippet", "")
            })
    return results

def _search_wikipedia(query: str, max_results: int = 5) -> List[Dict[str, str]]:
    """Searches Wikipedia OpenSearch API as an informative knowledge fallback."""
    try:
        headers = {"User-Agent": "SuperAgent/1.0 (internal@local)"}
        with httpx.Client(timeout=6.0, headers=headers) as client:
            resp = client.get(f"https://id.wikipedia.org/w/api.php?action=opensearch&search={query}&limit={max_results}&format=json")
            if resp.status_code == 200:
                data = resp.json()
                titles = data[1] if len(data) > 1 else []
                snippets = data[2] if len(data) > 2 else []
                urls = data[3] if len(data) > 3 else []
                items = []
                for i in range(len(titles)):
                    items.append({
                        "title": titles[i],
                        "url": urls[i] if i < len(urls) else "",
                        "snippet": snippets[i] if i < len(snippets) else ""
                    })
                return items
    except Exception:
        pass
    return []

def search_web(query: str, max_results: int = 5) -> str:
    """Performs a live web search using multi-engine fallbacks (Bing, DuckDuckGo, Wikipedia)."""
    results = []
    engine_used = "Bing"

    # 1. Try Bing Search (Fast, universally accessible in Indonesia)
    try:
        results = _search_bing(query, max_results=max_results)
    except Exception:
        results = []

    # 2. Fallback to DuckDuckGo if Bing returned nothing
    if not results:
        try:
            results = _search_ddg(query, max_results=max_results)
            engine_used = "DuckDuckGo"
        except Exception:
            results = []

    # 3. Fallback to Wikipedia OpenSearch
    if not results:
        try:
            results = _search_wikipedia(query, max_results=max_results)
            engine_used = "Wikipedia"
        except Exception:
            results = []

    if not results:
        return json.dumps({
            "status": "no_results",
            "query": query,
            "message": "Pencarian di internet tidak menemukan hasil yang relevan."
        })

    return json.dumps({
        "status": "success",
        "engine": engine_used,
        "query": query,
        "count": len(results),
        "results": results
    }, indent=2, ensure_ascii=False)

def fetch_web_page(url: str, max_chars: int = 6000) -> str:
    """Fetches a webpage, cleans the HTML, and returns the readable text content and title."""
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 SuperAgent/2.0 (contact: admin@local.test)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
            "Sec-Ch-Ua": '"Not-A.Brand";v="99", "Chromium";v="124"',
            "Sec-Ch-Ua-Mobile": "?0",
            "Sec-Ch-Ua-Platform": '"Windows"'
        }
        with httpx.Client(timeout=15.0, follow_redirects=True, headers=headers) as client:
            resp = client.get(url)
            if resp.status_code != 200:
                return json.dumps({"status": "error", "url": url, "http_status": resp.status_code, "error": f"Failed with HTTP {resp.status_code}"})

            soup = BeautifulSoup(resp.text, "html.parser")

            # Remove scripts, styles, iframes, ads
            for tag in soup(["script", "style", "noscript", "svg", "header", "footer", "nav", "aside"]):
                tag.decompose()

            title = soup.title.string.strip() if soup.title and soup.title.string else "Untitled"
            text = soup.get_text(separator="\n", strip=True)

            # Deduplicate multiple blank lines
            lines = [line.strip() for line in text.splitlines() if line.strip()]
            cleaned_text = "\n".join(lines)

            if len(cleaned_text) > max_chars:
                cleaned_text = cleaned_text[:max_chars] + f"\n... [Truncated: {len(cleaned_text) - max_chars} characters omitted]"

            return json.dumps({
                "status": "success",
                "url": url,
                "title": title,
                "content": cleaned_text
            }, ensure_ascii=False)
    except Exception as e:
        return json.dumps({"status": "error", "url": url, "error": str(e)})

def call_rest_api(
    url: str,
    method: str = "GET",
    headers: Optional[Dict[str, str]] = None,
    params: Optional[Dict[str, Any]] = None,
    json_body: Optional[Any] = None,
    timeout_sec: float = 20.0
) -> str:
    """Executes a generic HTTP REST API call (GET, POST, PUT, DELETE, PATCH)."""
    try:
        method = method.upper()
        with httpx.Client(timeout=timeout_sec) as client:
            resp = client.request(
                method=method,
                url=url,
                headers=headers,
                params=params,
                json=json_body
            )
            content_type = resp.headers.get("content-type", "")
            try:
                data = resp.json()
                body_str = json.dumps(data, indent=2, ensure_ascii=False)
            except Exception:
                body_str = resp.text[:4000]

            return json.dumps({
                "status": "success",
                "http_status": resp.status_code,
                "url": str(resp.url),
                "headers": dict(resp.headers),
                "body": body_str
            })
    except Exception as e:
        return json.dumps({"status": "error", "url": url, "error": str(e)})

def download_file(url: str, filename: str) -> str:
    """Downloads an external web resource/file directly into the local sandbox directory."""
    try:
        dest_path = Path(SANDBOX_DIR) / filename
        dest_path.parent.mkdir(parents=True, exist_ok=True)

        headers = {"User-Agent": "SuperAgent/1.0"}
        with httpx.Client(timeout=60.0, follow_redirects=True, headers=headers) as client:
            with client.stream("GET", url) as resp:
                if resp.status_code != 200:
                    return json.dumps({"status": "error", "url": url, "error": f"HTTP {resp.status_code}"})
                with open(dest_path, "wb") as f:
                    for chunk in resp.iter_bytes(chunk_size=8192):
                        f.write(chunk)

        size = dest_path.stat().st_size
        return json.dumps({
            "status": "success",
            "url": url,
            "saved_to": str(dest_path),
            "size_bytes": size,
            "filename": filename
        })
    except Exception as e:
        return json.dumps({"status": "error", "url": url, "error": str(e)})

def open_in_browser(url: str) -> str:
    """Opens a URL or web page directly in the laptop's default browser (Chrome/Edge)."""
    try:
        webbrowser.open(url)
        return json.dumps({
            "status": "success",
            "url": url,
            "message": f"Successfully launched '{url}' in your default browser."
        })
    except Exception as e:
        return json.dumps({"status": "error", "url": url, "error": str(e)})

