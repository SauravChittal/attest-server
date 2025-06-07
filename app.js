const express = require('express');
const snarkjs = require('snarkjs');
const fs = require('fs');
const cirjs = require('circomlibjs');
const e = require('express');

let tree;

const app = express();
  const port = 4000;

app.use(express.json());

app.listen(port, async () => {
  console.log("Hello This is a test");
  tree = await cirjs.newMemEmptyTrie();
});

app.get('/', (req, res) => {
  res.writeHead(200, {"content-type": 'text/html'});
  res.write("This is the attestation server");
});

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

app.post('/attest', async (req, res) => {
  console.log("Inside the valid post");
  const att = req.body.att;
  console.log(`Req ID is ${req.id}`);
  // Just for testing here remove later TODO
  req.id = Math.floor(Math.random() * 10000);
  // await tree.insert(req.id, att);
  await tree.insert(7, 77);

  const resi = await tree.find(tree.F.e(7));
  let siblings = resi.siblings;
  for (let i = 0; i < siblings.length; i++) {
    siblings[i] = tree.F.toObject(siblings[i]);
  }
  while (siblings.length < 10) siblings.push(0);

  // let oldKey, oldVal, isOld0;
  // if (res.found === false) {
  //   oldKey = resi.notFoundKey;
  //   oldVal = resi.notFoundVal;
  // } else {
  //   oldKey = req.id;
  //   oldVal = resi.foundValue;
  // }
  // isOld0 = resi.isOld0;
  const proof = {
    enabled: 1,
    fnc: 0,
    root: tree.F.toObject(tree.root),
    siblings: siblings,
    oldKey: 0,
    oldValue: 0,
    isOld0: 0,
    key: tree.F.toObject(tree.F.e(7)),
    value: tree.F.toObject(resi.foundValue)
  }
  for (let i in proof) {
    console.log(`${i}:${proof[i]} and ${typeof(i)}: ${typeof(proof[i])}`);
  }

  console.log("-----------------------------------------------");

  for (let i in resi) {
    console.log(`${i} maps to ${resi[i]}`);
    if (i === "foundValue") {
      console.log(`${i} maps to ${tree.F.toObject(resi[i])}`);
    }
  }
   let wasm, zkey;
  // WASM file
  wasm = fs.readFileSync('./mt_js/mt.wasm');

  zkey = fs.readFileSync('./mt.zkey');

  try {
    console.log("Inside try")// ;
    const { pf, pub } = await snarkjs.groth16.fullProve(proof, new Uint8Array(wasm), new Uint8Array(zkey));
    console.log(`Proof is ${pf} and pub is ${pub}`);
  } catch (e) {
    console.log(`Inside e and ${e}`);
  }
  res.send("Hi");
});
