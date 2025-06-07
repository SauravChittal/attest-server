#!/bin/bash

FILE=cve

circom ./circom/${FILE}.circom --r1cs --wasm --inspect --sym

cp ${FILE}* ./circom

snarkjs groth16 setup ./circom/${FILE}.r1cs ./circom/pot12_final.ptau ./circom/${FILE}.zkey

snarkjs zkey export verificationkey ./circom/${FILE}.zkey verif_key.json
