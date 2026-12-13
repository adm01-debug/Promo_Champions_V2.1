import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyGateway,
  diffSurface,
  parseConfigFunctions,
} from "./check-public-surface.mjs";

test("parseConfigFunctions lê blocos e respeita o default do CLI (verify_jwt=true)", () => {
  const toml = `
project_id = "x"

[functions.a]
verify_jwt = false

# comentário dentro do próximo bloco
[functions.b]
# verify_jwt = false
verify_jwt = true

[functions.c]
`;

  const got = parseConfigFunctions(toml);
  assert.equal(got.get("a"), false);
  assert.equal(got.get("b"), true);
  assert.equal(got.get("c"), true);
});

test("classifyGateway só chama de fechada o 401 do gateway", () => {
  assert.equal(
    classifyGateway(401, '{"code":"UNAUTHORIZED_NO_AUTH_HEADER","message":"Missing authorization header"}'),
    "fechada",
  );
  // 401 do próprio handler = aberta: a credencial foi conferida no código
  assert.equal(classifyGateway(401, '{"error":"invalid_signature"}'), "aberta");
  assert.equal(classifyGateway(405, '{"error":"method_not_allowed"}'), "aberta");
  assert.equal(classifyGateway(200, '{"status":"ok"}'), "aberta");
});

test("diffSurface acusa aberta não declarada e declarada que está fechada", () => {
  const declared = new Map([
    ["aberta-ok", false],
    ["mentirosa", false],
  ]);
  const real = new Map([
    ["aberta-ok", "aberta"],
    ["mentirosa", "fechada"],
    ["surpresa", "aberta"],
  ]);

  const tipos = diffSurface(declared, real).map((d) => `${d.slug}:${d.tipo}`);
  assert.deepEqual(tipos, [
    "mentirosa:declarada_aberta_esta_fechada",
    "surpresa:aberta_nao_declarada",
  ]);
});

test("diffSurface não acusa nada quando declaração bate com a realidade", () => {
  const declared = new Map([
    ["a", false],
    ["b", true],
  ]);
  const real = new Map([
    ["a", "aberta"],
    ["b", "fechada"],
  ]);
  assert.deepEqual(diffSurface(declared, real), []);
});
