import { expect, it } from 'vitest'
import { derive, openVault, seal } from '../lib/vault'

it('keeps private dates encrypted, rejects an incorrect PIN and uses a fresh IV for each edit', async () => {
  const data = { code: '170226', appointment: '2026-05-12', discreet: true }
  const vault = await derive('93745123')
  const record = await seal(data, vault)
  expect(Object.keys(record).sort()).toEqual(['ciphertext', 'iv', 'salt'])
  expect((await seal(data, vault)).iv).not.toBe(record.iv)
  expect((await openVault(record, '93745123')).data).toEqual(data)
  await expect(openVault(record, '123456')).rejects.toThrow()
})
