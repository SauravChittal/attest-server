const express = require('express');
const snarkjs = require('snarkjs');
const fs = require('fs');
const cirjs = require('circomlibjs');
const path = require('path');
const zke = require('@zk-email/sdk');
const ver = require('./supporting_files/ver.json');

const sdk = zke.default();

let tree;

const app = express();
const port = 4000;

const type = "EDDSA";

app.use(express.json());

app.listen(port, async () => {
  console.log("Hello This is a test");
  tree = await cirjs.newMemEmptyTrie();
});

app.get('/', (req, res) => {
  res.writeHead(200, { "content-type": 'text/html' });
  res.write("This is the attestation server");
});

async function unPack(proof, baseURL) {
  let proofP = proof;
  const blo = await zke.Blueprint.getBlueprintById(proofP.props.blueprintId, baseURL);
  return new zke.Proof(blo, proofP.props);
}

app.post('/attest', async (req, res) => {
  // const sdk = zkeSDE();
  if (type === "ZKEMAIL") {
    const blueprint = await sdk.getBlueprint("Bisht13/SuccinctZKResidencyInvite@v2");

    const bodP = req.body.emailProof;

    const unP = await unPack(bodP, bodP.blueprint.baseUrl);

    const verification = await blueprint.verifyProof(unP);

    if (verification === false) {
      res.send("Attestation Failed");
      return;
    }
  } else if (type === "EDDSA") {
    const poof = req.body.emailProof;
    const pubs = [];
    const veri = await snarkjs.groth16.verify(ver, pubs, poof);
    if (veri === false) {
      res.send("Attestation Failure");
      return;
    }
  }


  const att = req.body.att;
  const id = Number(req.body.id);
  await tree.insert(id, att);

  const resi = await tree.find(tree.F.e(id));
  let siblings = resi.siblings;
  for (let i = 0; i < siblings.length; i++) {
    siblings[i] = tree.F.toObject(siblings[i]);
  }
  while (siblings.length < 10) siblings.push(0);

  const proof = {
    enabled: 1,
    fnc: 0,
    root: tree.F.toObject(tree.root).toString(),
    siblings: siblings.map(x => x.toString()),
    oldKey: 0,
    oldValue: 0,
    isOld0: 0,
    key: tree.F.toObject(tree.F.e(id)).toString(),
    value: tree.F.toObject(resi.foundValue)
  }

  BigInt.prototype.toJSON = function () { return Number(this); };
  let wasm, zkey;
  // WASM file
  wasm = fs.readFileSync('./supporting_files/mt.wasm');

  zkey = fs.readFileSync('./supporting_files/mt.zkey');

  res.send(proof);
});
