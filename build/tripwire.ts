/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/tripwire.json`.
 */
export type Tripwire = {
  "address": "6bVG5XpoabGQvdaA8KRmQEPkgfTu5WqrYGjCiXrz4DPR",
  "metadata": {
    "name": "tripwire",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Liquidation cover for perp traders as binary touch markets on Solana"
  },
  "instructions": [
    {
      "name": "addMarket",
      "discriminator": [
        41,
        137,
        185,
        126,
        69,
        139,
        254,
        55
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "market",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  97,
                  114,
                  107,
                  101,
                  116
                ]
              },
              {
                "kind": "arg",
                "path": "feedId"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "feedId",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        },
        {
          "name": "params",
          "type": {
            "defined": {
              "name": "marketParams"
            }
          }
        }
      ]
    },
    {
      "name": "adminMint",
      "docs": [
        "Devnet only (requires the faucet to be enabled): the admin mints test",
        "USDC to seed the underwriter vault."
      ],
      "discriminator": [
        137,
        144,
        88,
        222,
        36,
        159,
        250,
        217
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "usdcMint",
          "writable": true
        },
        {
          "name": "destination",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "arm",
      "docs": [
        "Permissionless: a cover starts at the first Pyth update published after",
        "its purchase price. If that update shows the price still on the safe",
        "side, the cover is armed. If the barrier was already crossed (the buyer",
        "priced off a stale update after the market had moved), the cover is",
        "voided and the premium refunded: buying on stale prices cannot win."
      ],
      "discriminator": [
        230,
        51,
        249,
        116,
        166,
        65,
        21,
        70
      ],
      "accounts": [
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "market",
          "writable": true
        },
        {
          "name": "cover",
          "writable": true
        },
        {
          "name": "priceUpdate"
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "payoutAccount",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "buyCover",
      "docs": [
        "Buys cover: pays `payout` USDC if the price touches `barrier` (in the",
        "feed's exponent) before `expiry`. Down covers protect longs, up covers",
        "protect shorts."
      ],
      "discriminator": [
        43,
        59,
        234,
        123,
        199,
        21,
        0,
        167
      ],
      "accounts": [
        {
          "name": "buyer",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "market",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  97,
                  114,
                  107,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "market.feed_id",
                "account": "market"
              }
            ]
          }
        },
        {
          "name": "priceUpdate"
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "buyerUsdc",
          "writable": true
        },
        {
          "name": "cover",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  118,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "buyer"
              },
              {
                "kind": "arg",
                "path": "id"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "id",
          "type": "u64"
        },
        {
          "name": "direction",
          "type": "u8"
        },
        {
          "name": "barrier",
          "type": "i64"
        },
        {
          "name": "expiry",
          "type": "i64"
        },
        {
          "name": "payout",
          "type": "u64"
        },
        {
          "name": "maxPremium",
          "type": "u64"
        }
      ]
    },
    {
      "name": "deposit",
      "discriminator": [
        242,
        35,
        198,
        137,
        82,
        225,
        242,
        182
      ],
      "accounts": [
        {
          "name": "depositor",
          "signer": true
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "shareMint",
          "writable": true
        },
        {
          "name": "depositorUsdc",
          "writable": true
        },
        {
          "name": "depositorShares",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "expire",
      "docs": [
        "Permissionless: after the trigger grace period, release the collateral",
        "of an untouched cover back to the vault."
      ],
      "discriminator": [
        243,
        83,
        205,
        58,
        57,
        201,
        247,
        146
      ],
      "accounts": [
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "market",
          "writable": true
        },
        {
          "name": "cover",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "faucet",
      "docs": [
        "Devnet only: test USDC, rate-limited per wallet."
      ],
      "discriminator": [
        0,
        98,
        59,
        30,
        144,
        142,
        113,
        12
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "usdcMint",
          "writable": true
        },
        {
          "name": "destination",
          "writable": true
        },
        {
          "name": "claim",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  102,
                  97,
                  117,
                  99,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "initialize",
      "discriminator": [
        175,
        175,
        109,
        31,
        13,
        152,
        155,
        237
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "usdcMint",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  100,
                  99
                ]
              }
            ]
          }
        },
        {
          "name": "shareMint",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  104,
                  97,
                  114,
                  101,
                  115
                ]
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "rent",
          "address": "SysvarRent111111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "params",
          "type": {
            "defined": {
              "name": "configParams"
            }
          }
        }
      ]
    },
    {
      "name": "trigger",
      "docs": [
        "Permissionless: anyone holding a Pyth price account that shows the",
        "barrier was touched after the cover was armed can trigger the payout."
      ],
      "discriminator": [
        215,
        172,
        161,
        36,
        115,
        157,
        116,
        147
      ],
      "accounts": [
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "market",
          "writable": true
        },
        {
          "name": "cover",
          "writable": true
        },
        {
          "name": "priceUpdate"
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "payoutAccount",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "updateConfig",
      "discriminator": [
        29,
        158,
        252,
        191,
        10,
        83,
        219,
        99
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "params",
          "type": {
            "defined": {
              "name": "configParams"
            }
          }
        }
      ]
    },
    {
      "name": "updateMarket",
      "discriminator": [
        153,
        39,
        2,
        197,
        179,
        50,
        199,
        217
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "market",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  97,
                  114,
                  107,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "market.feed_id",
                "account": "market"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "params",
          "type": {
            "defined": {
              "name": "marketParams"
            }
          }
        }
      ]
    },
    {
      "name": "withdraw",
      "discriminator": [
        183,
        18,
        70,
        156,
        148,
        109,
        161,
        34
      ],
      "accounts": [
        {
          "name": "withdrawer",
          "signer": true
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "shareMint",
          "writable": true
        },
        {
          "name": "withdrawerUsdc",
          "writable": true
        },
        {
          "name": "withdrawerShares",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "shares",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "config",
      "discriminator": [
        155,
        12,
        170,
        224,
        30,
        250,
        204,
        130
      ]
    },
    {
      "name": "cover",
      "discriminator": [
        104,
        157,
        160,
        193,
        104,
        133,
        228,
        74
      ]
    },
    {
      "name": "faucetClaim",
      "discriminator": [
        88,
        39,
        189,
        221,
        15,
        215,
        24,
        248
      ]
    },
    {
      "name": "market",
      "discriminator": [
        219,
        190,
        213,
        55,
        0,
        227,
        198,
        154
      ]
    }
  ],
  "events": [
    {
      "name": "coverArmed",
      "discriminator": [
        166,
        227,
        60,
        24,
        169,
        81,
        96,
        170
      ]
    },
    {
      "name": "coverBought",
      "discriminator": [
        128,
        196,
        83,
        24,
        47,
        194,
        179,
        102
      ]
    },
    {
      "name": "coverExpired",
      "discriminator": [
        101,
        92,
        167,
        38,
        207,
        146,
        213,
        145
      ]
    },
    {
      "name": "coverTriggered",
      "discriminator": [
        27,
        40,
        164,
        172,
        92,
        169,
        3,
        13
      ]
    },
    {
      "name": "coverVoided",
      "discriminator": [
        106,
        235,
        148,
        62,
        252,
        241,
        123,
        94
      ]
    },
    {
      "name": "vaultFlow",
      "discriminator": [
        131,
        233,
        195,
        136,
        230,
        128,
        14,
        252
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidParams",
      "msg": "Invalid parameters"
    },
    {
      "code": 6001,
      "name": "invalidAmount",
      "msg": "Invalid amount"
    },
    {
      "code": 6002,
      "name": "invalidDirection",
      "msg": "Direction must be 0 (down) or 1 (up)"
    },
    {
      "code": 6003,
      "name": "invalidBarrier",
      "msg": "Barrier must be below the price for down cover and above it for up cover"
    },
    {
      "code": 6004,
      "name": "invalidExpiry",
      "msg": "Expiry is outside the market's allowed duration"
    },
    {
      "code": 6005,
      "name": "marketDisabled",
      "msg": "Market is disabled"
    },
    {
      "code": 6006,
      "name": "invalidPriceAccount",
      "msg": "Price account is not a Pyth PriceUpdateV2 account"
    },
    {
      "code": 6007,
      "name": "notFullyVerified",
      "msg": "Price update is not fully verified"
    },
    {
      "code": 6008,
      "name": "wrongFeed",
      "msg": "Price update is for a different feed"
    },
    {
      "code": 6009,
      "name": "stalePrice",
      "msg": "Price is stale"
    },
    {
      "code": 6010,
      "name": "invalidPrice",
      "msg": "Invalid price"
    },
    {
      "code": 6011,
      "name": "slippageExceeded",
      "msg": "Premium exceeds your maximum"
    },
    {
      "code": 6012,
      "name": "tooLikely",
      "msg": "Touch is too likely to insure"
    },
    {
      "code": 6013,
      "name": "tooClose",
      "msg": "Trigger is too close to the current price (minimum 1%)"
    },
    {
      "code": 6014,
      "name": "priceAccountNotPinned",
      "msg": "Purchases must use the market's Pyth price account"
    },
    {
      "code": 6015,
      "name": "insufficientCapacity",
      "msg": "Vault capacity exceeded"
    },
    {
      "code": 6016,
      "name": "capitalLocked",
      "msg": "Capital is locked backing open covers"
    },
    {
      "code": 6017,
      "name": "notActive",
      "msg": "Cover is not active"
    },
    {
      "code": 6018,
      "name": "notArmed",
      "msg": "Cover is not armed yet: it starts at the next Pyth update after purchase"
    },
    {
      "code": 6019,
      "name": "alreadyArmed",
      "msg": "Cover is already armed"
    },
    {
      "code": 6020,
      "name": "priceNotNewer",
      "msg": "Arming needs a Pyth update newer than the purchase price"
    },
    {
      "code": 6021,
      "name": "tooLate",
      "msg": "Trigger window has closed"
    },
    {
      "code": 6022,
      "name": "outsideWindow",
      "msg": "Price update is outside the cover window"
    },
    {
      "code": 6023,
      "name": "notTouched",
      "msg": "Barrier was not touched by this price"
    },
    {
      "code": 6024,
      "name": "notExpired",
      "msg": "Cover has not expired"
    },
    {
      "code": 6025,
      "name": "faucetDisabled",
      "msg": "Faucet is disabled"
    },
    {
      "code": 6026,
      "name": "faucetCooldown",
      "msg": "Faucet cooldown: try again later"
    },
    {
      "code": 6027,
      "name": "mathOverflow",
      "msg": "Math overflow"
    }
  ],
  "types": [
    {
      "name": "config",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "type": "pubkey"
          },
          {
            "name": "usdcMint",
            "type": "pubkey"
          },
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "shareMint",
            "type": "pubkey"
          },
          {
            "name": "locked",
            "type": "u64"
          },
          {
            "name": "totalPremiums",
            "type": "u64"
          },
          {
            "name": "totalPayouts",
            "type": "u64"
          },
          {
            "name": "coverCount",
            "type": "u64"
          },
          {
            "name": "maxUtilizationBps",
            "type": "u16"
          },
          {
            "name": "spreadBps",
            "type": "u16"
          },
          {
            "name": "minPremiumBps",
            "type": "u16"
          },
          {
            "name": "faucetEnabled",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "mintBump",
            "type": "u8"
          },
          {
            "name": "vaultBump",
            "type": "u8"
          },
          {
            "name": "shareBump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "configParams",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "maxUtilizationBps",
            "type": "u16"
          },
          {
            "name": "spreadBps",
            "type": "u16"
          },
          {
            "name": "minPremiumBps",
            "type": "u16"
          },
          {
            "name": "faucetEnabled",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "cover",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "payoutAccount",
            "type": "pubkey"
          },
          {
            "name": "id",
            "type": "u64"
          },
          {
            "name": "direction",
            "type": "u8"
          },
          {
            "name": "barrier",
            "type": "i64"
          },
          {
            "name": "expo",
            "type": "i32"
          },
          {
            "name": "spotAtOpen",
            "type": "i64"
          },
          {
            "name": "start",
            "type": "i64"
          },
          {
            "name": "expiry",
            "type": "i64"
          },
          {
            "name": "payout",
            "type": "u64"
          },
          {
            "name": "premium",
            "type": "u64"
          },
          {
            "name": "status",
            "type": "u8"
          },
          {
            "name": "settledPrice",
            "type": "i64"
          },
          {
            "name": "settledTime",
            "type": "i64"
          },
          {
            "name": "pricedAt",
            "type": "i64"
          },
          {
            "name": "armedAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "coverArmed",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "cover",
            "type": "pubkey"
          },
          {
            "name": "price",
            "type": "i64"
          },
          {
            "name": "publishTime",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "coverBought",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "cover",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "direction",
            "type": "u8"
          },
          {
            "name": "barrier",
            "type": "i64"
          },
          {
            "name": "expo",
            "type": "i32"
          },
          {
            "name": "spot",
            "type": "i64"
          },
          {
            "name": "expiry",
            "type": "i64"
          },
          {
            "name": "payout",
            "type": "u64"
          },
          {
            "name": "premium",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "coverExpired",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "cover",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "payout",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "coverTriggered",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "cover",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "price",
            "type": "i64"
          },
          {
            "name": "publishTime",
            "type": "i64"
          },
          {
            "name": "payout",
            "type": "u64"
          },
          {
            "name": "priceAccount",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "coverVoided",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "cover",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "refund",
            "type": "u64"
          },
          {
            "name": "price",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "faucetClaim",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "last",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "market",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "feedId",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "symbol",
            "type": {
              "array": [
                "u8",
                12
              ]
            }
          },
          {
            "name": "volBps",
            "type": "u32"
          },
          {
            "name": "minDuration",
            "type": "i64"
          },
          {
            "name": "maxDuration",
            "type": "i64"
          },
          {
            "name": "maxPayout",
            "type": "u64"
          },
          {
            "name": "openPayout",
            "type": "u64"
          },
          {
            "name": "priceAccount",
            "type": "pubkey"
          },
          {
            "name": "enabled",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "marketParams",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "priceAccount",
            "type": "pubkey"
          },
          {
            "name": "symbol",
            "type": {
              "array": [
                "u8",
                12
              ]
            }
          },
          {
            "name": "volBps",
            "type": "u32"
          },
          {
            "name": "minDuration",
            "type": "i64"
          },
          {
            "name": "maxDuration",
            "type": "i64"
          },
          {
            "name": "maxPayout",
            "type": "u64"
          },
          {
            "name": "enabled",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "vaultFlow",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "usdc",
            "type": "u64"
          },
          {
            "name": "shares",
            "type": "u64"
          },
          {
            "name": "deposit",
            "type": "bool"
          }
        ]
      }
    }
  ]
};
