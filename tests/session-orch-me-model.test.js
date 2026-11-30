import assert from 'node:assert/strict'
import test from 'node:test'
import { SessionOrch, sessionToolDefinition } from '../lib/session-orch.js'

const tool = sessionToolDefinition(new SessionOrch({}, { store: { find: () => undefined } }))

for (const { name, selected, lastRequest, options, expected } of [
  {
    name: 'reports the current session selection instead of host defaults or the previous request',
    selected: { provider: 'stepfun', model: 'step-5-preview' },
    lastRequest: { provider: 'clb', model: 'gpt-6.1-terra' },
    options: { provider: 'clb', model: 'gpt-6.2-sol' },
    expected: ['stepfun', 'step-5-preview'],
  },
  {
    name: 'falls back to the last request on a host without the current model API',
    lastRequest: { provider: 'stepfun', model: 'step-5-preview' },
    options: { provider: 'clb', model: 'gpt-6.2-sol' },
    expected: ['stepfun', 'step-5-preview'],
  },
  {
    name: 'retains the options fallback when there is no recorded route',
    options: { provider: 'clb', model: 'gpt-6.2-sol' },
    expected: ['clb', 'gpt-6.2-sol'],
  },
]) {
  test(`de_session me ${name}`, async () => {
    const agent = {
      id: 'session-test',
      options,
      ...(selected && { model: { current: () => selected } }),
      session: lastRequest ? { requestHeader: () => ({ config: lastRequest }) } : {},
    }
    const result = await tool.execute({ action: 'me' }, { agent })
    assert.equal(result.ok, true)
    assert.deepEqual([result.provider, result.model], expected)
    assert.ok(result.message.includes(expected.join('/')))
  })
}
