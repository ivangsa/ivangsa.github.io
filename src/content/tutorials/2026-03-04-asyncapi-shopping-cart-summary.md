---
title: "AsyncAPI Shopping Cart: From Event Contract to Running EDA"
date: 2026-03-04
summary: "How to define an AsyncAPI + Avro contract and derive Kafka producers/consumers for a multi-module event-driven application."
tags:
  - asyncapi-generator
  - kafka
  - avro
  - zenwave-sdk
  - spring-boot
featured: true
featuredImage: assets/tutorials/ShoppingCartAsyncAPI.png
featuredImageAlt: "AsyncAPI Shopping Cart: From Event Contract to Running EDA"
lang: en
---

## Where API Drift Actually Starts

Specifications and code are two different things. Without propper enforcement mechanisms in place, in the very moment you create code from a specification API-Drift starts. It doesn't matter if you create the code manually or generate it from the specification, if generated code is editable by developers, eventually it will drift.

Over time the AsyncAPI document turns into documentation rather than the actual source of truth, and the system slowly drifts away from the contract that originally defined it.

ZenWave is designed to avoid that situation. Instead of a one-time code generation, ZenWave generates code that is not editable and must be regenerated from the specification every time it is built. If you source the AsyncAPI contract from it's canonical source, the AsyncAPI contract remains the **center of the development workflow**. Producers and consumers continuously derive their messaging layer from latest contract, keeping event payloads, channels, and operations aligned with the specification as the system evolves.

In this tutorial we will see how to prevent API-Drift during develpment using ZenWave SDK for AsyncAPI and Avro.

---

## Define the AsyncAPI Contract, Then Derive the Implementation

The Shopping Cart example models events in AsyncAPI (with Avro schemas) and uses that model to generate production-ready messaging code.

The architecture is organized in modules with clear responsibilities:

- `apis`: AsyncAPI + Avro definitions versioned and shared as artifacts
- `shopping-cart`: provider service exposing REST operations and publishing cart events
- `client`: consumer service subscribing to shopping-cart events

From the contract, ZenWave generates typed Kafka producers and consumers, including operation-oriented methods (for example cart created, item added/updated/removed, checkout), so services implement business logic without hand-writing low-level messaging plumbing.

---

## The Contract Comes From a Domain Model

In tag `v20261205` the AsyncAPI and Avro files are generated from a ZDL model of the shopping cart, together with the OpenAPI definition and the backend code, and nobody edits them by hand.

The model now describes a real shopping cart with some business behaviour, because a cart with a list of items you can add and remove is just CRUD. It has:

- a lifecycle, where a cart is `OPEN` until checkout and then `CHECKED_OUT` for good
- cart lines as value objects with a `sku`, a `quantity` and a `unitPrice`, using a `Money` value object (amount and currency) for prices and for the cart total
- business rules written in natural language in a `rules` block: one line per product, total = Σ quantity × unitPrice in a single currency, quantity between 1 and 99, no checkout of an empty cart...

The REST API follows those rules:

- the first item added creates the cart, and emits `ShoppingCartCreated` before `ShoppingCartItemAdded`
- reading a cart has no side effects, so an unknown customer gets a `404` instead of a new empty cart
- checkout is a command, `POST /api/shopping-cart/{customerId}/checkout`, and `ShoppingCartCheckedOut` carries the lines and the total
- unknown carts or lines return `404`, and touching a checked-out cart or breaking a rule returns `409`
- removing the last item leaves the cart with a zero total in its currency

The generator writes the boring parts. The rules are implemented in the service, by an LLM or by you, reading them from the model, because that last mile is what the generator can not do. And when the generator gets something wrong we don't edit the generated files: an overlay fixes the output at generation time and the issue goes to `GENERATOR-ISSUES.md`.

---

## Why This Matters

By deriving code from versioned AsyncAPI contracts, teams reduce API drift and keep event payloads and channel operations aligned across producer and consumer modules. The example also demonstrates testability through in-memory implementations for event publishing/consumption flows.

---

## Explore the Example

**Documentation**  
https://www.zenwave360.io/docs/examples/eda-examples/asyncapi-shopping-cart/

**Walkthrough of the model and the generated backend**  
https://www.zenwave360.io/docs/zenwave-sdk/backend-application/

**Source Code** (tag `v20261205`)  
https://github.com/ZenWave360/zenwave-playground/tree/v20261205/examples/asyncapi-shopping-cart
