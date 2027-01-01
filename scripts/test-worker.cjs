const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {test} = require('node:test')
const vm = require('node:vm')

const source = readFileSync(require.resolve('../sw.js'), 'utf8')
const origin = 'https://sharedtrucks.com'

function worker() {
  const listeners = {}
  const state = {deleted: [], activated: false, claimed: false, online: false}
  const context = {
    URL, Headers, Response,
    Request: class extends Request {
      constructor(path, options) { super(new URL(path, origin), options) }
    },
    self: {
      location: {origin},
      addEventListener(type, fn) { listeners[type] = fn },
      async skipWaiting() { state.activated = true },
      clients: {async claim() { state.claimed = true }}
    },
    caches: {
      async open(name) {
        state.current = name
        return {async addAll(files) { state.files = files }}
      },
      async keys() { return ['other-app', 'sharedtrucks-public-prior', state.current] },
      async delete(key) { state.deleted.push(key) },
      async match(path) {
        return new Response('<!doctype html><html lang="am">' + path, {
          headers: {'permissions-policy': 'camera=()', 'content-length': '32'}
        })
      }
    },
    async fetch() {
      if (!state.online) throw new Error('Network unavailable')
      return new Response('network response')
    }
  }
  vm.runInNewContext(source, context)
  function request(path, options) {
    let response
    listeners.fetch({
      request: {url: new URL(path, origin).href, method: 'GET', headers: new Headers(), mode: 'navigate', ...options},
      respondWith(result) { response = result }
    })
    return response
  }
  function dispatch(type, data) {
    let task
    if (type === 'message' && !listeners.message) return
    listeners[type]({data, waitUntil(result) { task = result }})
    return task
  }
  return {state, request, dispatch}
}

test('only public assets are installed and old tabs cannot force activation', async () => {
  const {state, dispatch} = worker()
  await dispatch('install')
  assert.ok(state.files.length)
  for (const file of state.files) {
    assert.equal(new URL(file.url).origin, origin)
    assert.equal(file.method, 'GET')
    assert.equal(file.credentials, 'omit')
    assert.equal(file.redirect, 'error')
  }
  await dispatch('message', 'unknown')
  assert.equal(state.activated, false)
  await dispatch('message', 'activate-update')
  assert.equal(state.activated, false)
  await dispatch('activate')
  assert.equal(state.claimed, true)
  assert.deepEqual(state.deleted, ['sharedtrucks-public-prior'])
})

test('widget, authenticated, private, and arbitrary requests pass through untouched', () => {
  const {request} = worker()
  for (const path of [
    'https://cargochatter.com/shipment-widget.js', 'https://cargochatter.com/widget/sharedtrucks',
    '/widget/sharedtrucks', '/api/shipment', '/auth', '/?token=sample', '/om/?id=1',
    '/broker/assets/freight.svg?signature=sample'
  ]) {
    assert.equal(request(path), undefined)
    assert.equal(request(path, {mode: 'cors'}), undefined)
  }
  assert.equal(request('/', {method: 'POST'}), undefined)
  assert.equal(request('/', {headers: new Headers({authorization: 'example'})}), undefined)
  assert.equal(request('/', {headers: new Headers({range: 'bytes=1-'})}), undefined)
  assert.equal(request('/', {mode: 'cors'}), undefined)
})

test('public navigation prefers live HTML and marks offline responses', async () => {
  const {state, request} = worker()
  state.online = true
  assert.equal(await (await request('/am/')).text(), 'network response')
  state.online = false
  const response = await request('/am/index.html')
  assert.equal(await response.text(), '<!doctype html><html data-offline lang="am">/am/')
  assert.equal(response.headers.get('permissions-policy'), 'camera=()')
  assert.equal(response.headers.has('content-length'), false)
})
