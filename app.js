const express = require('express');
const snarkjs = require('snarkjs');
const fs = require('fs');
const cirjs = require('circomlibjs');
const path = require('path');
const zke = require('@zk-email/sdk');
const ver = require('./ver.json');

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
  console.log(`Blo is ${JSON.stringify(blo)}`);
  return new zke.Proof(blo, proofP.props);
}

app.post('/attest', async (req, res) => {
  // const sdk = zkeSDE();
  if (type === "ZKEMAIL") {
    const blueprint = await sdk.getBlueprint("Bisht13/SuccinctZKResidencyInvite@v2");

    console.log(`EM Proof is ${req.body.emailProof}`);
    const bodP = req.body.emailProof;
    console.log(`URL is ${bodP.blueprint.baseUrl}`);

    const unP = await unPack(bodP, bodP.blueprint.baseUrl);

    console.log(`Typeof bodP is ${JSON.stringify(unP)}`);

    // fs.writeFile("test.json", req.b// ody.emailProof, (err) => {
    //   if (err) throw err;
    //   console.log("File written correctly");
    // })

    const verification = await blueprint.verifyProof(unP);

    console.log(`Verification is ${verification}`);

    for (let i in verification) {
      console.log(`In verification, ${i} maps to ${verification[i]}`);
    }
    console.log("");
    console.log(`Verif success is ${typeof verification}`);

    if (verification === false) {
      res.send("Attestation Failed");
      return;
    }
  } else if (type === "EDDSA") {
    console.log("Inside EDDSA");
    const poof = req.body.emailProof;
    const pubs = [];
    const veri = await snarkjs.groth16.verify(ver, pubs, poof);
    console.log(`Verification is ${veri}`);
    if (veri === false) {
      res.send("Attestation Failure");
      return;
    }
  }


  const att = req.body.att;
  const id = Number(req.body.id);
  console.log(`${id} and ${att} and ${typeof (id)} and ${typeof (att)}`)
  await tree.insert(id, att);
  // await tree.insert(7, 77);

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
  console.log("-----------------------------------------------");

  for (let i in resi) {
    console.log(`${i} maps to ${resi[i]}`);
    if (i === "foundValue") {
      console.log(`${i} maps to ${tree.F.toObject(resi[i])}`);
    }
  }


  console.log("----------------------------------------------------");

  BigInt.prototype.toJSON = function () { return Number(this); };
  console.log(JSON.stringify(proof));

  console.log("----------------------------------------------------");
  // console.log(JSON.stringify(proof));

  let wasm, zkey;
  // WASM file
  wasm = fs.readFileSync('./mt_js/mt.wasm');

  zkey = fs.readFileSync('./mt.zkey');

  // const { proof: pf, publicSignals } = await snarkjs.groth16.fullProve(proof, wasm, zkey);
  // console.log(`Proof is ${pf} and pub is ${publicSignals}`);

  res.send(proof);
});
