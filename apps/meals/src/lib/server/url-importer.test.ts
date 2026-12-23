import { describe, expect, it, vi } from 'vitest'
import { importRecipeFromUrl } from './url-importer'

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])

describe('url-importer', () => {
  it.each([
    'http://localhost:8788',
    'http://169.254.169.254/latest/meta-data',
    'http://10.0.0.5',
    'http://127.0.0.1/secret',
    'file:///etc/passwd',
  ])('rejects SSRF URL %s before fetching', async (badUrl) => {
    const fetchMock = vi.fn()
    await expect(importRecipeFromUrl({ url: badUrl, fetchImpl: fetchMock })).rejects.toThrow()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('blocks SSRF via HTTP redirect to a private/metadata address', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(null, {
        status: 302,
        headers: { Location: 'http://169.254.169.254/latest/meta-data' },
      })
    })

    await expect(
      importRecipeFromUrl({ url: 'https://example.com/recipe', fetchImpl: fetchMock }),
    ).rejects.toThrow(/cannot be fetched|invalid url/i)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('parses direct schema.org/Recipe JSON-LD, durations, ingredients, steps, and verbatim sourceText', async () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Recipe",
              "name": "Herb Roast Chicken",
              "description": "Crispy roasted bird with lemon and thyme.",
              "prepTime": "PT20M",
              "cookTime": "PT1H15M",
              "recipeYield": "4 servings",
              "image": "https://cdn.example.com/chicken.png",
              "recipeIngredient": [
                "2 tablespoons olive oil",
                "1 1/2 teaspoons kosher salt"
              ],
              "recipeInstructions": [
                { "@type": "HowToStep", "text": "Heat oven to 425F." },
                { "@type": "HowToStep", "text": "<p>Roast until golden and <strong>165F</strong>.</p>" }
              ]
            }
          </script>
        </head>
        <body></body>
      </html>
    `

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const target = String(input)
      if (target === 'https://www.example.com/herb-chicken') {
        return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } })
      }
      if (target === 'https://cdn.example.com/chicken.png') {
        return new Response(PNG_BYTES, { status: 200, headers: { 'Content-Type': 'image/png' } })
      }
      return new Response('not found', { status: 404 })
    })

    const uploadMock = vi.fn(async () => ({
      url: '/protected/meals/api/uploads/chicken.png',
      thumbUrl: '/protected/meals/api/uploads/chicken-thumb.jpg',
    }))

    const result = await importRecipeFromUrl({
      url: 'https://www.example.com/herb-chicken',
      fetchImpl: fetchMock,
      uploadImage: uploadMock,
    })

    expect(result.title).toBe('Herb Roast Chicken')
    expect(result.sourceUrl).toBe('https://www.example.com/herb-chicken')
    expect(result.sourceLabel).toBe('example.com')
    expect(result.prepTime).toBe(20)
    expect(result.cookTime).toBe(75)
    expect(result.servings).toBe(4)
    expect(result.ingredients).toHaveLength(2)
    expect(result.ingredients[0]).toMatchObject({
      original: '2 tablespoons olive oil',
      name: 'olive oil',
      quantity: 2,
      unit: 'tbsp',
    })
    expect(result.ingredients[0].aisle).toBeTruthy()
    expect(result.steps).toEqual([
      'Heat oven to 425F.',
      'Roast until golden and 165F.',
    ])
    expect(result.sourceText).toContain('Herb Roast Chicken')
    expect(result.sourceText).toContain('2 tablespoons olive oil')
    expect(result.sourceText).toContain('1. Heat oven to 425F.')
    expect(result.imageUrl).toBe('/protected/meals/api/uploads/chicken.png')
    expect(result.thumbUrl).toBe('/protected/meals/api/uploads/chicken-thumb.jpg')
    expect(uploadMock).toHaveBeenCalledTimes(1)
  })

  it('parses @graph JSON-LD with HowToSection and ImageObject', async () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@graph": [
                { "@type": "WebPage", "name": "Blog Post" },
                {
                  "@type": ["Recipe", "CreativeWork"],
                  "name": "Miso Soup & Noodles",
                  "prepTime": "PT10M",
                  "totalTime": "PT30M",
                  "recipeYield": ["2 bowls", "2"],
                  "image": { "@type": "ImageObject", "url": "/images/miso.jpg" },
                  "recipeIngredient": ["3 cups vegetable broth"],
                  "recipeInstructions": [
                    {
                      "@type": "HowToSection",
                      "name": "Broth",
                      "itemListElement": [
                        { "@type": "HowToStep", "text": "Warm the broth gently." }
                      ]
                    },
                    {
                      "@type": "HowToSection",
                      "name": "Finish",
                      "itemListElement": [
                        { "@type": "HowToStep", "text": "Whisk in miso off heat." }
                      ]
                    }
                  ]
                }
              ]
            }
          </script>
        </head>
      </html>
    `

    const fetchMock = vi.fn(
      async () =>
        new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    )
    const result = await importRecipeFromUrl({
      url: 'https://kitchen.example.org/miso',
      fetchImpl: fetchMock,
    })

    expect(result.title).toBe('Miso Soup & Noodles')
    expect(result.prepTime).toBe(10)
    expect(result.cookTime).toBe(20)
    expect(result.servings).toBe(2)
    expect(result.steps).toEqual(['Warm the broth gently.', 'Whisk in miso off heat.'])
    expect(result.sourceText).toContain('Broth')
    expect(result.sourceText).toContain('Whisk in miso off heat.')
  })

  it('falls back to Cheerio readable text extraction when JSON-LD is absent', async () => {
    const html = `
      <html>
        <head>
          <title>Fallback Pasta - My Blog</title>
          <meta property="og:title" content="Lemon Garlic Pasta" />
          <meta property="og:image" content="https://img.example.com/pasta.jpg" />
          <style>.ads { display: none; }</style>
        </head>
        <body>
          <nav>Home | About | Subscribe</nav>
          <main>
            <h1>Lemon Garlic Pasta</h1>
            <p>Boil 8 oz spaghetti until al dente.</p>
            <ul>
              <li>8 oz spaghetti</li>
              <li>3 cloves garlic</li>
            </ul>
            <p>Toss with lemon zest and olive oil.</p>
          </main>
          <footer>Copyright 2026</footer>
          <script>window.track = true</script>
        </body>
      </html>
    `

    const fetchMock = vi.fn(
      async () => new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } }),
    )
    const result = await importRecipeFromUrl({
      url: 'https://blog.example.com/lemon-pasta',
      fetchImpl: fetchMock,
    })

    expect(result.title).toBe('Lemon Garlic Pasta')
    expect(result.sourceLabel).toBe('blog.example.com')
    expect(result.ingredients).toEqual([])
    expect(result.steps).toEqual([])
    expect(result.sourceText).toContain('8 oz spaghetti')
    expect(result.sourceText).toContain('Toss with lemon zest and olive oil.')
    expect(result.sourceText).not.toContain('Subscribe')
    expect(result.sourceText).not.toContain('Copyright 2026')
    expect(result.sourceText).not.toContain('window.track')
  })

  it('succeeds with imageUrl undefined when image re-host fails with 403 or timeout', async () => {
    const html = `
      <script type="application/ld+json">
        {
          "@type": "Recipe",
          "name": "Tomato Toast",
          "image": "https://cdn.example.com/blocked.jpg",
          "recipeIngredient": ["1 slice sourdough"],
          "recipeInstructions": ["Toast bread and top with tomato."]
        }
      </script>
    `

    const fetch403 = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('blocked.jpg')) {
        return new Response('Forbidden', { status: 403 })
      }
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } })
    })
    const uploadMock = vi.fn()

    const res1 = await importRecipeFromUrl({
      url: 'https://example.com/toast',
      fetchImpl: fetch403,
      uploadImage: uploadMock,
    })
    expect(res1.title).toBe('Tomato Toast')
    expect(res1.imageUrl).toBeUndefined()
    expect(res1.thumbUrl).toBeUndefined()
    expect(uploadMock).not.toHaveBeenCalled()

    const fetchTimeout = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('blocked.jpg')) {
        throw new DOMException('The operation timed out.', 'TimeoutError')
      }
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } })
    })

    const res2 = await importRecipeFromUrl({
      url: 'https://example.com/toast',
      fetchImpl: fetchTimeout,
      uploadImage: uploadMock,
    })
    expect(res2.title).toBe('Tomato Toast')
    expect(res2.imageUrl).toBeUndefined()
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('skips uploading non-raster image responses even with image content-type header', async () => {
    const html = `
      <script type="application/ld+json">
        {
          "@type": "Recipe",
          "name": "Fake Image Dish",
          "image": "https://cdn.example.com/evil.jpg",
          "recipeIngredient": ["1 pinch salt"],
          "recipeInstructions": ["Stir."]
        }
      </script>
    `
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('evil.jpg')) {
        return new Response('<svg onload="alert(1)"></svg>', {
          status: 200,
          headers: { 'Content-Type': 'image/jpeg' },
        })
      }
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } })
    })
    const uploadMock = vi.fn()

    const res = await importRecipeFromUrl({
      url: 'https://example.com/fake',
      fetchImpl: fetchMock,
      uploadImage: uploadMock,
    })

    expect(res.imageUrl).toBeUndefined()
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('rejects non-HTML/XML content types on the recipe page fetch and cancels the body', async () => {
    let canceled = false
    const stream = new ReadableStream({
      cancel() {
        canceled = true
      },
    })
    const fetchMock = vi.fn(
      async () =>
        new Response(stream, {
          status: 200,
          headers: { 'Content-Type': 'application/pdf' },
        }),
    )

    await expect(
      importRecipeFromUrl({ url: 'https://example.com/book.pdf', fetchImpl: fetchMock }),
    ).rejects.toThrow(/unsupported content type/i)
    expect(canceled).toBe(true)
  })

  it('cancels chunked HTML stream immediately once it exceeds 2 MB', async () => {
    const chunk = new Uint8Array(512 * 1024).fill(0x61) // 512 KB
    let pulled = 0
    let canceled = false
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++
        controller.enqueue(chunk)
        if (pulled >= 20) controller.close()
      },
      cancel() {
        canceled = true
      },
    })

    const fetchMock = vi.fn(
      async () =>
        new Response(stream, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }, // no Content-Length
        }),
    )

    await expect(
      importRecipeFromUrl({ url: 'https://example.com/huge', fetchImpl: fetchMock }),
    ).rejects.toThrow(/too large/i)
    expect(canceled).toBe(true)
    // 5 chunks (2.5 MB) exceed 2 MB + 1 prefetched chunk from default highWaterMark: 1
    expect(pulled).toBeLessThanOrEqual(6)
  })

  it('cancels chunked image stream exceeding 10 MB without failing the recipe import', async () => {
    const html = `
      <script type="application/ld+json">
        {
          "@type": "Recipe",
          "name": "Chunked Photo Soup",
          "image": "https://cdn.example.com/huge-chunked.png",
          "recipeIngredient": ["1 cup broth"],
          "recipeInstructions": ["Heat broth."]
        }
      </script>
    `
    const chunk = new Uint8Array(2 * 1024 * 1024) // 2 MB
    chunk.set(PNG_BYTES, 0)
    let pulled = 0
    let canceled = false
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++
        controller.enqueue(chunk)
        if (pulled >= 20) controller.close()
      },
      cancel() {
        canceled = true
      },
    })

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('huge-chunked.png')) {
        return new Response(stream, {
          status: 200,
          headers: { 'Content-Type': 'image/png' }, // no Content-Length
        })
      }
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } })
    })
    const uploadMock = vi.fn()

    const result = await importRecipeFromUrl({
      url: 'https://example.com/soup',
      fetchImpl: fetchMock,
      uploadImage: uploadMock,
    })

    expect(result.title).toBe('Chunked Photo Soup')
    expect(result.imageUrl).toBeUndefined()
    expect(uploadMock).not.toHaveBeenCalled()
    expect(canceled).toBe(true)
    // 6 chunks (12 MB) exceed 10 MB + 1 prefetched chunk from default highWaterMark: 1
    expect(pulled).toBeLessThanOrEqual(7)
  })

  it('cancels unconsumed redirect response bodies', async () => {
    let redirectCanceled = false
    const redirectBody = new ReadableStream({
      cancel() {
        redirectCanceled = true
      },
    })
    const html = `
      <script type="application/ld+json">
        {
          "@type": "Recipe",
          "name": "Redirected Recipe",
          "recipeIngredient": ["1 egg"],
          "recipeInstructions": ["Cook egg."]
        }
      </script>
    `
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === 'https://example.com/old') {
        return new Response(redirectBody, {
          status: 301,
          headers: { Location: 'https://example.com/new' },
        })
      }
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } })
    })

    const result = await importRecipeFromUrl({
      url: 'https://example.com/old',
      fetchImpl: fetchMock,
    })

    expect(result.title).toBe('Redirected Recipe')
    expect(redirectCanceled).toBe(true)
  })

  it('invokes fetch without an options receiver (Cloudflare workerd safety)', async () => {
    const html = `
      <script type="application/ld+json">
        {
          "@type": "Recipe",
          "name": "Strict Fetch Recipe",
          "recipeIngredient": ["1 potato"],
          "recipeInstructions": ["Roast."]
        }
      </script>
    `
    const strictFetch: typeof fetch = async function (this: unknown) {
      if (this !== undefined && this !== globalThis) {
        throw new TypeError('Illegal invocation: function called with incorrect this reference')
      }
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } })
    }

    const result = await importRecipeFromUrl({
      url: 'https://example.com/strict',
      fetchImpl: strictFetch,
    })

    expect(result.title).toBe('Strict Fetch Recipe')
  })
})
