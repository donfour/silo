/**
 * Local structured-output bridge. Accept JSON patches from an agent on stdin or
 * a design brief for an installed Ollama model. Model output is never executed.
 */
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const path = 'src/config/city.json'
const input = readFileSync(0, 'utf8').trim()
const current = JSON.parse(readFileSync(path))
const integer = (minimum, maximum) => ({ type: 'integer', minimum, maximum })
const number = (minimum, maximum) => ({ type: 'number', minimum, maximum })
const properties = {
  stairDirection: { type: 'integer', enum: [-1, 1] },
  seed: integer(0, 2147483647),
  floorCount: integer(12, 199),
  floorHeight: number(4.15, 5.05),
  centralVoidRadius: number(17, 21),
  walkwayWidth: number(4.25, 5.4),
  outerRadius: number(37, 42),
  structuralColumnInterval: { type: 'integer', enum: [4, 6, 8] },
  maintenanceFloorInterval: integer(3, 12),
  stairWidth: number(3.1, 3.56),
  cameraFov: number(53, 81),
  playerEyeHeight: number(1.5, 1.9),
  railingHeight: number(1, 1.25),
  startLevel: integer(2, 74),
}
const schema = { type: 'object', additionalProperties: false, properties }
let patch
if (process.argv.includes('--prompt')) {
  const model = process.env.OLLAMA_MODEL
  if (!model) throw Error('Set OLLAMA_MODEL to the name of an installed local model.')
  const system =
    'Return a JSON patch to the current city. Only change numeric fields that match the brief. Distances in metres. Keep startLevel between 2 and 38 percent of floorCount for the residential start. Leave at least 7 m of space behind the galleries (outerRadius minus centralVoidRadius minus walkwayWidth). Current settings ' +
    JSON.stringify(current)
  const response = await fetch('http://127.0.0.1:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      format: schema,
      options: { temperature: 0 },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: input },
      ],
    }),
  })
  if (!response.ok) throw Error('Ollama HTTP ' + response.status)
  patch = JSON.parse((await response.json()).message.content)
} else patch = JSON.parse(input)
assert.ok(patch && typeof patch === 'object' && !Array.isArray(patch), 'Expected a JSON object')
for (const [key, value] of Object.entries(patch)) {
  assert.ok(Object.hasOwn(properties, key), 'Unknown or layout-sensitive parameter ' + key)
  const rules = properties[key]
  assert.ok(
    Number.isFinite(value) && (rules.type !== 'integer' || Number.isInteger(value)),
    key + ' must be numeric',
  )
  assert.ok(
    rules.enum ? rules.enum.includes(value) : value >= rules.minimum && value <= rules.maximum,
    key + ' outside the supported range',
  )
}
const c = { ...current, ...patch }
assert.ok(c.startLevel <= c.floorCount * 0.38, 'Choose a residential start level')
assert.ok(
  c.outerRadius - c.centralVoidRadius - c.walkwayWidth >= 7,
  'Leave space between the galleries and structural shell',
)
const output = JSON.stringify(c, null, 2) + '\n'
if (process.argv.includes('--apply')) {
  writeFileSync(path + '.new', output)
  renameSync(path + '.new', path)
}
process.stdout.write(output)
