---
title: "Arcadia Editions: An OpenSource AsyncAPI Governance Case Study"
summary: "Arcadia Editions is a fictional company built in the open to show an AsyncAPI governance process that keeps working after years, based on automation instead of policies and enforcement. This article walks through the whole thing: the problems it was designed to reproduce, the three principles behind it, the pipelines, the two contracts of every service, the architecture manifest, and how you can configure provisioning and code generation in your own services."
date: 2026-11-25
tags:
  - arcadia
  - eda
  - asyncapi
  - governance
  - zenwave
featured: false
featuredImage: assets/articles/arcadia-editions/015-arcadia-editions-asyncapi-governance-case-study.webp
featuredImageAlt: "Arcadia Editions: AsyncAPI Governance, the first fully open-source AsyncAPI case study, showing contracts feeding an automated pipeline that produces code, Kafka platform resources and an architecture catalog."
draft: false
disclaimer: arcadia
sameAs:
  - https://www.linkedin.com/pulse/arcadia-editions-opensource-asyncapi-governance-case-iv%C3%A1n-fggse/
  - https://medium.com/@ivangsa/arcadia-editions-an-opensource-asyncapi-governance-case-study-a4c6b435ea63
discord: "The whole Arcadia governance story in one article, from the problems to the pipelines. If you only read one article of the series, make it this one."
---

This article is an overview of Arcadia Editions and of the governance process we built around its AsyncAPI files. It is also the companion of the Arcadia Editions case study, which will soon be published on [asyncapi.com](https://www.asyncapi.com/casestudies/arcadiaeditions). The case study answers the usual questions about versions, tools and schemas. Here I explain the reasons behind those answers, and each section links to the article or the talk that covers it in depth.

## The user journey

Arcadia Editions is an open source case study for API governance, and this article is built as a user journey. It follows what a team goes through when it adopts this process, from the first problem to the daily work, and each step has its own section, so you can use this list as the table of contents:

1. [**Why Arcadia exists**](#why-arcadia-exists): why governance based on policies fades, and what a process built to last looks like.
2. [**Meet Arcadia Editions**](#meet-arcadia-editions): the fictional company, its Place Order flow and the repositories that hold it.
3. [**Message brokers are part of your API**](#message-brokers-are-part-of-your-api): if you configure your message broker and your APIs from different sources, they will eventually drift, and your API will no longer represent what your platform provides. This section is about how to use AsyncAPI as the source of truth to provision your Kafka platform in CI/CD.
4. [**Code generation alone doesn't stop application drift**](#code-generation-alone-doesnt-stop-application-drift): if developers can edit the generated code, or it's generated from a local copy, you have a second source of truth. Arcadia generates a complete, non-editable SDK from the contract's canonical location on every build, and the compiler becomes the drift detector.
5. [**Understanding one API is easy, but nobody sees the Whole Picture**](#understanding-one-api-is-easy-but-nobody-sees-the-whole-picture): in Arcadia Editions we document not only what a service provides, but also what it consumes from other services. The pipelines use this information to feed a central [architecture manifest](#the-architecture-manifest) automatically, so you don't need to open every service repository to find your consumers.
6. [**Authoring contracts without writing YAML**](#authoring-contracts-without-writing-yaml): writing the contracts by hand or generating them from ZDL.
7. [**Clone it and make it yours**](#clone-it-and-make-it-yours): this section shows how to run the provisioning pipeline from your laptop and how to generate the SDK in your services, so you can see how each piece works and copy the configuration into your own repositories.
   - [Platform drift: provisioning Kafka from the contracts](#platform-drift-provisioning-kafka-from-the-contracts)
   - [Application drift: generating the SDK in your services](#application-drift-generating-the-sdk-in-your-services)
8. [**Governance built to last**](#governance-built-to-last): governance and policy can only keep API and platform in sync by discipline. With automation and a single source of truth you can make this work in the long run, automatically. You don't keep them in sync, the governance process does.

Every step links to the article or the talk that covers it in depth, and to the code that you can clone and run.

## Why Arcadia exists

I have seen many API governance initiatives in event-driven architectures. Most of them are based on policies: naming rules, a wiki page, a review board, a checklist in the pull request template. They work on team discipline. Until exceptions arise, teams change, and governance gradually relaxes.

I believe the answer is not more policies or stricter enforcement. The answer is automation: if topics, schemas, permissions, application code... are all derived from the AsyncAPI files, keeping them aligned is a side effect of the normal work of the teams. Nobody has to remember a rule. That is what I call **a governance process built to last.**

Arcadia Editions is the company I built to show this working end to end. It is fictional, but everything is real code and real pipelines, and it is all public in the [arcadia-editions GitHub organization](https://github.com/arcadia-editions). You can clone it, check every claim in this article against the repositories, and reuse whatever is useful for you.

## Meet Arcadia Editions

In the story, Arcadia Editions is a specialty retailer of limited-edition board games. They sell in drops: a fixed number of copies goes on sale at a given time, and when they are gone, they are gone. This makes inventory the scarce resource, so the checkout flow reserves stock before taking the payment, and every failure path ends in a compensation. The payment authorization is voided, the stock goes back to the pool and the order is cancelled.

We discovered this flow with Event Storming and modeled it as the [Place Order flow](https://github.com/arcadia-editions/arcadia-editions-architecture/blob/main/business-flows/place-order-flow.zfl) in ZFL, a small language for business flows. If you want the long version, it starts in [Meet Arcadia Editions](/articles/arcadia/001-meet-arcadia-editions) and continues in [Finding Arcadia Editions' Architecture](/articles/arcadia/005-finding-bounded-contexts).

![Event Storming board of Arcadia Editions with events, commands, policies and hotspots](/assets/articles/arcadia-editions/eventstorming-events-commands-policies-hotspots.jpg)

The Place Order flow crosses five bounded contexts, owned by different teams: Orders Checkout, Catalog Inventory, Payments Processing, Fulfillment Shipping and Notifications. They talk through domain events on Kafka, with Confluent Cloud as broker and Schema Registry.

The GitHub organization is organized the same way a real company would organize it:

| Repository | What it holds |
| --- | --- |
| `{domain}-{service}-api`, one per service | `asyncapi.yml`, `asyncapi-client.yml`, the Avro schemas, `openapi.yml` and the ZDL domain model |
| [api-contract-commons](https://github.com/arcadia-editions/api-contract-commons) | Shared AsyncAPI sections: servers, common headers, message traits, retry and dead letter queues |
| [api-product-workflows](https://github.com/arcadia-editions/api-product-workflows) | The reusable GitHub Actions workflows for CI, releases and Kafka provisioning |
| [arcadia-editions-architecture](https://github.com/arcadia-editions/arcadia-editions-architecture) | The business flows and `zenwave-architecture.yml`, the architecture manifest |
| [arcadia-event-catalog](https://github.com/arcadia-editions/arcadia-event-catalog) | The generated EventCatalog site |
| `{domain}-{service}-service-java`, one per service: [orders-checkout](https://github.com/arcadia-editions/orders-checkout-service-java), [catalog-inventory](https://github.com/arcadia-editions/catalog-inventory-service-java), [payments-processing](https://github.com/arcadia-editions/payments-processing-service-java), [fulfillment-shipping](https://github.com/arcadia-editions/fulfillment-shipping-service-java), [notifications-consumer](https://github.com/arcadia-editions/notifications-consumer-service-java) | The five Spring Boot microservices of the Place Order flow, with their SDK generated from both contracts |
| [arcadia-editions-microservices-compose](https://github.com/arcadia-editions/arcadia-editions-microservices-compose) | The `docker-compose.yml` that runs the five microservices together with PostgreSQL, Kafka and Schema Registry, and the scripts to clone and build them |

There is also a modulith implementation of the whole domain, in [Spring Modulith with Java](https://github.com/arcadia-editions/arcadia-editions-modulith-service-java), [Spring Modulith with Kotlin](https://github.com/arcadia-editions/arcadia-editions-modulith-service-kotlin) and [Quarkus](https://github.com/arcadia-editions/arcadia-editions-modulith-service-quarkus). Its events are internal to the modulith, so it does not use Kafka or AsyncAPI, and it is not part of this case study.

## Message brokers are part of your API

This is the first problem Arcadia reproduces. The AsyncAPI file describes the topics, and provisioning scripts (Terraform/JuliOps/Concluent-Cli) live in another repository describes them again. Or part of the configuration was never in the AsyncAPI file, and it lives only in that Terraform, or in the Confluent console. 

The problem: you have two sources of truth, and everybody hopes they stay in sync forever. They don't.

Sooner or later they diverge. The AsyncAPI file says the retention of a topic is seven days, but somebody changed it to one day in the console last month, and nobody reviews that Terraform against the API. After a few of these, people stop reading the API and they start asking someone.

### The broker is part of the API

In REST you can mostly ignore the gateway when you design a client. In an event-driven architecture you can't ignore the broker, because its settings shape how producers and consumers are designed:

- partitions decide how many consumers can run in parallel, and the ordering you get
- retention decides how far back a consumer can replay. A consumer for one week of retention is not designed the same way as one for one year
- schema compatibility decides the order of the rollouts. With `FORWARD` compatibility the producer can be deployed first, with `BACKWARD` the consumers must be deployed first

So these settings belong in the contract, next to the operations and the schemas. [AsyncAPI Governance Built to Last](/articles/arcadia/014-async-api-governance-built-to-last) explains this argument in more detail.

### The APIs are the source of truth

The first principle of Arcadia removes the duplication: **the APIs are the source of truth, and everything else is derived from them**. Application code, Kafka topics, schemas, permissions, documentation... all of it is generated from the AsyncAPI and Avro files, and nobody edits a derived artifact by hand.

For this to work, the contract has to carry everything the platform needs. AsyncAPI Kafka bindings cover most of it, and Arcadia adds a few extensions for the rest. This is a channel of `orders-checkout-api`, with production values and overrides for the develop environment:

```yaml
channels:
  order-created-event-v1:
    address: orders-checkout.order-created.event.avro.v1
    messages:
      OrderCreatedEvent:
        $ref: "#/components/messages/OrderCreatedEvent"
    bindings:
      kafka:
        partitions: 3
        replicas: 3
        topicConfiguration:
          cleanup.policy: [ "delete" ]
          retention.ms: 604800000
        x-env-server-overrides:
          develop:
            partitions: 1
            replicas: 1
```

The schema compatibility is declared in a message trait, and provisioning applies it to the subject in Schema Registry:

```yaml
KafkaSchemaCompatibility:
  bindings:
    kafka:
      bindingVersion: '0.5.0'
      schemaIdLocation: 'payload'
      schemaLookupStrategy: 'TopicNameStrategy'
      x-schemaCompatibility: 'FORWARD'
```

Things that are the same for every service are not copied either. Servers, common headers and the retry and dead letter tiers live in [api-contract-commons](https://github.com/arcadia-editions/api-contract-commons), and every contract points to them with a remote `$ref`.

> If you are using Apicurio Registy or Artifactory as the source of truth for your schemas, then your `$ref`s should point there. For simplicty we are using the github raw files as the source of truth for our schemas and API definitions.

### API drift has two faces

API drift is the progressive divergence between the declared contract and the system that implements and operates it. In event-driven architectures it has two faces, as I explained in [API Drift in Event-Driven Architectures has Two Faces](https://www.asyncapi.com/blog/api-drift-in-event-driven-architectures-has-two-faces):

![The declared AsyncAPI contract describes both application schemas, headers and operations, and platform topics, partitions, retention and schema evolution](/assets/articles/arcadia-editions/013-declared-api-application-platform.png)

- **Application drift**: the code of producers and consumers does something different from what the contract says. A field with another name, a header that nobody sends, a listener on the wrong topic...
- **Platform drift**: the topics, schemas and permissions in the broker are different from what the contract says.

This is the second principle of Arcadia: **API and platform stay in sync automatically, without much policy or enforcement**. Because both sides are derived from the same AsyncAPI file, each kind of drift has a detector that runs on every change:

| | Derived from AsyncAPI | Drift detector | Tool |
| --- | --- | --- | --- |
| Application drift | A complete, non-editable Java SDK: models, headers, typed producers and typed listeners | The compiler | [ZenWave AsyncAPI Generator](https://www.zenwave360.io/zenwave-sdk/plugins/asyncapi-generator/) |
| Platform drift | Terraform for Kafka topics, Schema Registry subjects and ACLs | `terraform plan` | [ZenWave AsyncAPI Ops](https://www.zenwave360.io/zenwave-sdk/plugins/asyncapi-ops/) |

On the application side, the compiler catches the drift, as long as the generated code follows a few rules. That is the [next section](#code-generation-alone-doesnt-stop-application-drift).

On the platform side, every pull request that touches a contract runs `terraform plan`, so the reviewers see exactly which topics, schemas and ACLs change in the cluster before anything is applied. This also works in the other direction. If someone changes the retention by hand in the console, the next plan shows the same diff in reverse, and the apply puts back what the contract says. The details are in [Provisioning Infrastructure with Terraform from AsyncAPI](/articles/arcadia/013-infrastructure-provisioning-asyncapi-terraform) and in the talk [Stop API Drift: Provision Kafka from AsyncAPI](https://youtu.be/S8Sknrdl1jM).

![AsyncAPI and Avro schemas go through the provisioning automation and become Kafka topics and Schema Registry subjects](/assets/articles/arcadia-editions/015-asyncapi-to-kafka-schema-registry.png)

<div class="youtube-embed">
<iframe src="https://www.youtube.com/embed/S8Sknrdl1jM" title="Stop API Drift: Provision Kafka from AsyncAPI" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
</div>

### Treat your APIs as products

Each service has its own `*-api` repository, separate from the code of the service, with its own release lifecycle. The pipelines are thin GitHub Actions callers that delegate to the shared [api-product-workflows](https://github.com/arcadia-editions/api-product-workflows):

- **CI** validates and lints every changed contract on each pull request. The linting started with Spectral and has been migrated to [OpenLint](https://github.com/openlint/openlint), the community-driven fork of Spectral, with the same rules: the same ruleset and the same custom functions, with only the base OpenAPI ruleset switched from `spectral:oas` to `openlint:openapi`. Both rulesets are versioned and published from [api-product-workflows](https://github.com/arcadia-editions/api-product-workflows/blob/main/docs/openlint-workflows.md), and the pipelines download them pinned by version and checksum.
- **Releases** tag the contracts and publish them as Maven packages. `asyncapi.yml`, `asyncapi-client.yml` and the Avro schemas are released together as one bundle, so consumers depend on a released contract and not on a copy.
- **Provisioning** generates the Terraform from the AsyncAPI files. Merging to `develop` provisions the development cluster, and each release packs that Terraform so the same files are promoted to pre and prod.

The major version is part of the channel name and of the topic address, as in `orders-checkout.order-created.event.avro.v1`. I wrote about this way of working in [Treat Your Domain Models and APIs as Products](/articles/arcadia/010-treat-your-service-apis-as-products).

## Code generation alone doesn't stop application drift

The second problem is on the other face of drift, between the API and the application code. Code generation is the usual answer, but it only works while the generated code stays derived from the contract.

A common pattern is to download a copy of the AsyncAPI file, run a one-time generator and commit the DTOs it writes. From then on they are source code: developers open them, fix them and adapt them to what the application needs. The producers, the listener signatures and the header names are written by hand next to them. The code has become a second source of truth, and a renamed operation or field in the contract goes unnoticed until it fails at runtime.

### Three rules for the application side

In Arcadia, code generation follows three rules:

- **Generated code is non-editable.** This is not a file permission. Editing generated code is not a supported step of the workflow: a fix goes into the AsyncAPI file, and the generator replaces all its output at once.
- **Generate the complete SDK.** Generating the models is not enough. If producers, listener signatures, header names or validation are written by hand, they drift. The SDK contains every piece that can be derived from the contract: Avro models, headers, typed producers, typed listener interfaces and the Spring implementation that connects them to Kafka. The team owns only the business logic on top of it.
- **Read the contract from its canonical location.** A git tag, a Maven artifact, Apicurio, Artifactory... never a local copy, because a copy falls behind the contract very quickly.

### The compiler is the drift detector

With these rules, the SDK is generated in `target` on every build, so nobody can edit it. When a contract changes, the generated code changes with it, and the build fails in the handwritten code that still assumes the old contract.

In the talk I show it with a shopping cart: a mistaken change renames an operation and a field of an Avro schema, and the next build fails twice, once for the old operation and once for the old field. Drift is very hard to ignore when the application doesn't compile.

<div class="youtube-embed">
<iframe src="https://www.youtube.com/embed/AwZoXxyQj9o" title="Stop API Drift: Generate Java from AsyncAPI" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
</div>

### Versioned artifact or build-time generation

There are two ways to ship the SDK. You can publish one versioned artifact for each API version, or generate it during the build of each application. A large matrix of runtime versions, or application-specific options such as date types, numeric types or a transactional outbox, can make a prebuilt artifact awkward, so Arcadia generates the SDK at build time. The mechanics are different, but the rule is the same: generate the complete SDK, and never edit the generated code.

The configuration of the two Arcadia services is in [Application drift: generating the SDK in your services](#application-drift-generating-the-sdk-in-your-services), and the talk is [Stop API Drift: Generate Java from AsyncAPI](/talks/2026-10-26-stop-api-drift-generate-java-from-asyncapi).

## Understanding one API is easy, but nobody sees the Whole Picture

The third problem is the one I find in every company with more than a handful of services. Reading one API is easy. Finding out who reads from a given topic means reading every API in every repository, and in practice nobody does it. So before changing `OrderConfirmed`, you ask in a chat channel and you hope the right people answer.

### Public contract and client contract

AsyncAPI v3 is [application-centric](https://www.asyncapi.com/docs/reference/specification/v3.0.0#introduction). Each file describes what this application does, its `send` and `receive` operations, and not what others can do with it. That does not prevent using more than one file to describe different aspects of the same service, and in Arcadia every service has two:

- `asyncapi.yml` is the **public surface**: the topics the service owns and the messages it publishes. This is what other teams read.
- `asyncapi-client.yml` is **internal**: the channels the service consumes, written as `$ref`s to the public contracts of their producers. It is not published to consumers, but it is documented, versioned and released, because provisioning needs it.

This is the client contract of Orders Checkout consuming an event from Payments, with its retry and dead letter topics:

```yaml
# orders-checkout-api/asyncapi-client.yml (excerpt)
channels:
  payment-authorized-event-v1:
    $ref: https://raw.githubusercontent.com/arcadia-editions/payments-processing-api/main/asyncapi.yml#/channels/payment-authorized-event-v1

operations:
  onPaymentAuthorizedEvent:
    action: receive
    channel:
      $ref: "#/channels/payment-authorized-event-v1"
    bindings:
      kafka:
        x-error-topics:
          addressTemplate: "${groupId}.__.${channel.address}.${suffix}"
          retryTopics: 3
          retrySuffixes: [retry-5s, retry-30s, retry-5m]
          retry:
            $ref: https://raw.githubusercontent.com/arcadia-editions/api-contract-commons/refs/heads/main/asyncapi-error-topics.yml#/components/error-topics/retry/silver
          dlq:
            $ref: https://raw.githubusercontent.com/arcadia-editions/api-contract-commons/refs/heads/main/asyncapi-error-topics.yml#/components/error-topics/dlq/compliance
```

The two files provision different things. From the public contract we create the topics, register the schemas and give write permissions. From the client contract we create nothing on the producer's side, we only give read permissions, plus the retry and dead letter topics of that consumer:

| Resource | From `asyncapi.yml` (owned) | From `asyncapi-client.yml` (consumed) |
| --- | --- | --- |
| Kafka topic, with partitions and config | Created | Not created |
| Schema subject and compatibility level | Registered and set | Not touched |
| Topic ACLs | `WRITE` and `DESCRIBE` per `send` operation | `READ` and `DESCRIBE` per `receive` operation |
| Schema Registry access | `DeveloperRead` per subject | `DeveloperRead` per subject |
| Retry and dead letter topics | | Created from `x-error-topics` |

For `orders-checkout-api` the first plan adds 31 resources: 1 service account, 4 topics, 4 schemas, 4 subject configs, 12 topic ACLs and 6 role bindings.

![The public contract asyncapi.yml and the client contract asyncapi-client.yml of Orders Checkout, and the Kafka resources each one provisions](/assets/articles/arcadia-editions/015-public-vs-client-contract.webp)

And this is the important rule: **if you don't declare that you consume a topic, you don't get permission to read it**. Without permission, you don't consume.

It may sound strict, but it is what keeps the process honest. Nobody can start reading a topic in secret, because the only way to get read access is to add the channel to your client contract, and that goes through the same pull request, the same review and the same pipeline as everything else. As a consequence, the list of consumers of every topic is always written down, in the client contracts.

### The architecture manifest

That solves who the consumers are, but the answer is still spread across dozens of `asyncapi-client.yml` files in dozens of repositories. With two services you can open them by hand. With a hundred you can't.

This is the third principle of Arcadia: **one architecture manifest gathers what is spread across repositories, without repeating it**. The manifest, [`zenwave-architecture.yml`](https://github.com/arcadia-editions/arcadia-editions-architecture/blob/main/zenwave-architecture.yml), is the index of every domain, service and contract, with pointers to the files and the released versions:

```yaml
"orders-checkout":
  id: "orders.checkout.orders-checkout"
  repository: "orders-checkout-api"
  version: "0.1.0"
  artifacts:
    - type: asyncapi
      path: "asyncapi.yml"
      version: "0.1.0"
      releaseGroup: asyncapi-all
    - type: asyncapi-client
      path: "asyncapi-client.yml"
      version: "0.1.0"
      releaseGroup: asyncapi-all
  consumers:
    - "payments.payment-processing.payments-processing#asyncapi-client"
    - "fulfillment.shipping.fulfillment-shipping#asyncapi-client"
    - "notifications.customer-communications.notifications-consumer#asyncapi-client"
```

The teams don't maintain it by hand. Every API release sends a `repository_dispatch` to the architecture repository, and the `update-architecture-manifest` workflow updates the released versions and the consumers of each contract, merges the change and triggers the rebuild of the EventCatalog. The manifest is explained in [The Master YAML: A Manifest of Your Entire Architecture](/articles/arcadia/011-master-yaml-architecture-manifest).

![A release in an api repo triggers the architecture manifest update, which feeds the EventCatalog, ZenWave Platform for VSCode and future tools](/assets/articles/arcadia-editions/015-release-to-manifest-loop.webp)

A central YAML file is not very interesting by itself. What makes it useful is that it stays accurate without anyone looking after it, and then you can build tools on top of it that answer the questions you can't answer by browsing repositories.

### First use: EventCatalog

The first tool we built on top of the manifest is the ZenWave EventCatalog generator. It reads the manifest, follows the pointers to every AsyncAPI file, and builds the [Arcadia Event Catalog](https://arcadia-editions.github.io/arcadia-event-catalog/), a public website with every domain, service and event, and the producers and consumers of each one. Each `*-api` repository also has a `SUMMARY.md`, an `EVENT_CATALOG.md` and a `CHANGELOG.md` that the catalog picks up.

The website is for the people who will never open a YAML file, business and technical. It is rebuilt after every API release, so it is never older than the last release.

![AsyncAPI and Avro schemas go through the generator and become the documentation of the architecture](/assets/articles/arcadia-editions/015-asyncapi-to-event-catalog.png)

More about it in [Arcadia Architecture Manifest meets Event Catalog](/articles/arcadia/012-arcadia-architecture-manifest-meets-event-catalog).

![OrderConfirmed event with producer and consumer in the generated catalog](/assets/articles/arcadia-editions/012-order-confirmed-event.png)

### Second use: ZenWave Platform for VSCode

The EventCatalog is good for browsing. But when you are working on a contract, you want the same information in your editor, next to the files you are changing.

[ZenWave Platform for VSCode](https://www.zenwave360.io/zenwave-platform/) is an open source extension that loads the architecture manifest into VSCode. It shows the domains, services and contracts of the whole architecture as a tree, and from there you can navigate between them and open every artifact, either from your local workspace or straight from GitHub.

![The Arcadia manifest loaded in ZenWave Platform for VSCode, with domains, services, artifacts and consumers as a tree, and the Place Order flow open next to it](/assets/articles/arcadia-editions/015-zenwave-platform-tree-view.webp)

The question from the beginning of this section, who consumes your events, becomes a click. Under each service, the tree lists its consumers, and you can jump to the client contract of each one.

Because the manifest knows where every file lives, you can also open a contract or an Avro schema of another team without cloning their repository.

![The asyncapi.yml of Orders Checkout opened from the manifest in VSCode, with the model outline and the AsyncAPI Preview rendering next to the source](/assets/articles/arcadia-editions/015-zenwave-platform-asyncapi-preview.webp)

ZenWave Platform is being built right now, so expect it to change while you read this. I am building it because I wanted the manifest to be useful during the daily work and not only as a website.

The extension is not only for AsyncAPI. The same tree opens the business flows and the domain models, and the editor shows an outline of the open file. For a ZFL flow it also renders the flow as lanes and as a sequence diagram that you can copy as Mermaid.

![The Place Order flow in ZenWave Platform, with the flow outline, the ZFL source and the generated sequence diagram](/assets/articles/arcadia-editions/015-zenwave-platform-zfl-sequence-diagram.webp)

### More uses will come

Once the manifest is accurate, every question about the architecture as a whole becomes a query on one file: impact analysis before a breaking change, unused topics, services without consumers, a context for AI agents working across repositories... I expect more tools to appear on top of it, from us or from anybody else, because the manifest format and its JSON schema are public.

## Authoring contracts without writing YAML

Everything above works with AsyncAPI and Avro files written by hand, and many teams will prefer that. Teams can also write their domain model in ZDL, a small language for domain models, and generate the AsyncAPI and Avro files from it. Either way, the governed artifact is the AsyncAPI file: the pipelines, the provisioning and the manifest only look at the AsyncAPI and Avro files, so how they were written doesn't matter.

![Design-level Event Storming mapped to ZDL: aggregates, commands, events and services](/assets/articles/sdd/design-level-eventstorming-to-zdl.png)

For editing, we use VSCode with [AsyncAPI Preview](https://marketplace.visualstudio.com/items?itemName=asyncapi.asyncapi-preview) to render and validate the contracts, and ZenWave Platform to navigate them. The ZDL side is explained in [DSL Modeling for APIs: Generate OpenAPI and AsyncAPI from ZDL](/articles/arcadia/009-dsl-modeling-for-apis-generate-openapi-and-asyncapi-from-zdl).

## Clone it and make it yours

This is the practical part. Everything above is configured in public repositories, so instead of a demo to try, this section shows how each piece is set up, so you can clone the code, see how it works and copy the configuration into your own services.

Remember that [API drift has two faces](#api-drift-has-two-faces). Each face has its own setup, in different repositories:

| | Drift between | Where it is configured | What you set up |
| --- | --- | --- | --- |
| [Platform drift](#platform-drift-provisioning-kafka-from-the-contracts) | the API and the broker | each `*-api` repository and [api-product-workflows](https://github.com/arcadia-editions/api-product-workflows) | GitHub Actions that generate and plan the Terraform for Kafka from the contracts |
| [Application drift](#application-drift-generating-the-sdk-in-your-services) | the API and the code of the services | [orders-checkout-service-java](https://github.com/arcadia-editions/orders-checkout-service-java) and [payments-processing-service-java](https://github.com/arcadia-editions/payments-processing-service-java) | the Maven plugin that generates the SDK from the contracts on every build |

If you want the big picture before reading any YAML, the [Arcadia Event Catalog](https://arcadia-editions.github.io/arcadia-event-catalog/) shows the whole Place Order flow.

### Platform drift: provisioning Kafka from the contracts

In Arcadia, provisioning runs in GitHub Actions. Each `*-api` repository has only thin caller workflows, and all the logic lives in the shared [api-product-workflows](https://github.com/arcadia-editions/api-product-workflows):

- `artifact-ci.yml` runs on every pull request. When an AsyncAPI contract changes, it generates the Terraform and shows the `terraform plan`.
- `provision-kafka-develop.yml` applies the plan on every push to `develop`.
- `provision-kafka.yml` is a manual entry point, to provision without a commit.

The caller in `orders-checkout-api` is just this:

```yaml
jobs:
  provision-kafka:
    uses: arcadia-editions/api-product-workflows/.github/workflows/provision-kafka-develop.yml@main
    with:
      service_repo: orders-checkout-api
      pipeline_ref: main
    secrets: inherit
```

The pipeline asks the [architecture manifest](#the-architecture-manifest) which contracts belong to the service, so for `orders-checkout-api` it picks up `asyncapi.yml` and `asyncapi-client.yml` together, without any configuration in the service.

To see how it works, you don't need to fork the organization. The guide [Run Kafka provisioning on your laptop](https://github.com/arcadia-editions/api-product-workflows/blob/main/docs/run-kafka-provisioning-locally.md) runs the same scripts as the pipeline, from the `orders-checkout-api` contracts to your own Confluent Cloud cluster. You need:

- JBang, to run the ZenWave generator as `jbang zw`
- Terraform 1.2 or newer, and an HCP Terraform account for the state
- the Confluent CLI, and a Confluent Cloud account with one environment, one Kafka cluster and Schema Registry

You clone `api-product-workflows` and `orders-checkout-api` side by side, run `bootstrap-confluent-ci.sh` once to create the service account that Terraform uses, and then:

```bash
cd orders-checkout-api
source ../api-product-workflows/.env.confluent-ci
source ../api-product-workflows/.env.terraform-cloud
../api-product-workflows/scripts/terraform/provision-kafka-local.sh develop
```

The guide shows how to read the contract as topics, schemas and ACLs, and how the plan reacts to a config change, to a new consumer and to drift from the console. When you want the same thing in your own GitHub organization, `bootstrap-confluent-ci.sh --github-secrets` also stores the credentials as GitHub secrets, and you only need to add the caller workflows to your `*-api` repositories.

### Application drift: generating the SDK in your services

The five microservices are public, one `*-service-java` repository per service, and [arcadia-editions-microservices-compose](https://github.com/arcadia-editions/arcadia-editions-microservices-compose) clones, builds and runs all of them with `docker compose up`. The examples in this section use [orders-checkout-service-java](https://github.com/arcadia-editions/orders-checkout-service-java) and [payments-processing-service-java](https://github.com/arcadia-editions/payments-processing-service-java). Clone one of them and run `mvn compile`: the SDK is generated during the build with the [ZenWave SDK Maven plugin](https://www.zenwave360.io/zenwave-sdk/plugins/asyncapi-generator/). The SDK is complete: Avro models, headers, typed producers, typed listener interfaces and the Spring implementation that connects them to Kafka. It is generated into `target`, so every build deletes it and writes it again.

The important rule here is that **the build reads the contract from its canonical location, never from a local copy**. A copy of `asyncapi.yml` in `src/main/resources` is the beginning of application drift. The canonical location can be:

- the released Maven package of the `*-api` repository, read from the classpath
- an HTTP URL, like a GitHub raw URL, Apicurio, Artifactory... with credentials if needed

The Arcadia services use GitHub raw URLs. The repositories are public, so they don't need credentials, but the `authentication` settings stay in the configuration, commented out, as a reference for private repositories or for Apicurio.

The plugin reads one file per execution, so each service has two executions: `generate-asyncapi` for `asyncapi.yml` and `generate-asyncapi-client` for `asyncapi-client.yml`. This is the configuration of `orders-checkout-service-java`, with the URLs shortened:

```xml
<properties>
    <basePackage>com.arcadiaeditions.orders.checkout</basePackage>
    <asyncapi.inputSpec>https://raw.githubusercontent.com/arcadia-editions/orders-checkout-api/refs/heads/main/asyncapi.yml</asyncapi.inputSpec>
    <asyncapi.avro.imports>.../orders-checkout-api/.../avro/StockUnavailableItem.avsc,.../avro/OrderConfirmedItem.avsc,...</asyncapi.avro.imports>
    <asyncApiProducerApiPackage>${basePackage}.asyncapi.provider</asyncApiProducerApiPackage>
    <asyncApiConsumerApiPackage>${basePackage}.asyncapi.provider</asyncApiConsumerApiPackage>

    <asyncapi.client.inputSpec>https://raw.githubusercontent.com/arcadia-editions/orders-checkout-api/refs/heads/main/asyncapi-client.yml</asyncapi.client.inputSpec>
    <asyncapi.client.avro.imports>.../catalog-inventory-api/.../avro/StockReleaseReason.avsc,.../avro/StockReleasedItem.avsc</asyncapi.client.avro.imports>
    <asyncApiClientApiPackage>${basePackage}.asyncapi.client</asyncApiClientApiPackage>
</properties>

<plugin>
    <groupId>io.zenwave360.sdk</groupId>
    <artifactId>zenwave-sdk-maven-plugin</artifactId>
    <version>${zenwave.version}</version>
    <configuration>
        <inputSpec>${asyncapi.inputSpec}</inputSpec>
        <skip>false</skip>
        <addCompileSourceRoot>true</addCompileSourceRoot>
        <addTestCompileSourceRoot>true</addTestCompileSourceRoot>
        <!-- <authentication> -->
        <!--     <authentication><key>API_KEY</key><value>XXX</value></authentication> -->
        <!-- </authentication> -->
    </configuration>
    <executions>
        <execution>
            <id>generate-asyncapi</id>
            <phase>generate-sources</phase>
            <goals><goal>generate</goal></goals>
            <configuration>
                <generatorName>AsyncAPIGenerator</generatorName>
                <configOptions>
                    <role>provider</role>
                    <producerApiPackage>${asyncApiProducerApiPackage}</producerApiPackage>
                    <consumerApiPackage>${asyncApiConsumerApiPackage}</consumerApiPackage>
                    <avroCompilerProperties.imports>${asyncapi.avro.imports}</avroCompilerProperties.imports>
                </configOptions>
            </configuration>
        </execution>
        <execution>
            <id>generate-asyncapi-client</id>
            <phase>generate-sources</phase>
            <goals><goal>generate</goal></goals>
            <configuration>
                <inputSpec>${asyncapi.client.inputSpec}</inputSpec>
                <generatorName>AsyncAPIGenerator</generatorName>
                <configOptions>
                    <!-- asyncapi-client.yml is written from this service's point of view (action: receive) -->
                    <role>provider</role>
                    <producerApiPackage>${asyncApiClientApiPackage}</producerApiPackage>
                    <consumerApiPackage>${asyncApiClientApiPackage}</consumerApiPackage>
                    <avroCompilerProperties.imports>${asyncapi.client.avro.imports}</avroCompilerProperties.imports>
                </configOptions>
            </configuration>
        </execution>
    </executions>
    <dependencies>
        <dependency>
            <groupId>io.zenwave360.sdk.plugins</groupId>
            <artifactId>asyncapi-generator</artifactId>
            <version>${zenwave.version}</version>
        </dependency>
    </dependencies>
</plugin>
```

The Avro imports list the types that the event schemas reference by name, with the dependencies first. A URL can't be listed like a folder, so each file is listed explicitly. The client execution imports the types of the producers, in this case from `catalog-inventory-api`.

Both executions use `role` `provider`, and this surprises people the first time. The plugin also has a `client` role, which reads the producer's `asyncapi.yml` and generates the opposite side of each operation. But `asyncapi-client.yml` is already written from the point of view of this service: its operations are `action: receive`, so generating it as provider gives exactly the listeners it declares. With `client` on the remote `asyncapi.yml` of each producer, you would need a list of `operationIds` in the pom to choose what you consume. That is a second copy of the list that is already in `asyncapi-client.yml`, and nothing would stop a service from generating a listener for a topic it never declared.

#### Where the SDK lives

The generated SDK lives outside the hexagon, one package per contract:

- `<basePackage>.asyncapi.provider`, generated from `asyncapi.yml`
- `<basePackage>.asyncapi.client`, generated from `asyncapi-client.yml`

We don't split it into `commands` and `events`, because one contract can both send and receive. Payments, for example, consumes some of its own events, like `payment-failed` to retry the payment, from the same `asyncapi.yml` where it publishes them. The Avro classes follow the namespace of their schema, so the types of another team end up in that team's package. This is the generated tree of `orders-checkout-service-java`:

```text
com/arcadiaeditions/
├── orders/checkout/
│   ├── asyncapi/
│   │   ├── provider/                  # from asyncapi.yml
│   │   │   ├── OrdersCheckoutEventsProducer.java
│   │   │   └── DefaultOrdersCheckoutEventsProducer.java
│   │   └── client/                    # from asyncapi-client.yml
│   │       ├── IPaymentAuthorizedEventV1ConsumerService.java
│   │       ├── PaymentAuthorizedEventV1Consumer.java
│   │       ├── IStockReleasedEventV1ConsumerService.java
│   │       └── StockReleasedEventV1Consumer.java
│   └── events/avro/                   # OrderCreated, OrderConfirmed, OrderCancelled, StockUnavailable...
├── payments/processing/events/avro/   # PaymentAuthorized
└── catalog/inventory/events/avro/     # StockReleased, StockReleasedItem, StockReleaseReason
```

In the IDE, the generated SDK sits in `target/generated-sources/zenwave`, and the handwritten service injects the typed producer like any other dependency:

![orders-checkout-service-java in IntelliJ, with the generated asyncapi provider and client packages under target, and OrdersCheckoutServiceImpl using the generated OrdersCheckoutEventsProducer](/assets/articles/arcadia-editions/015-generated-sdk-in-ide.webp)

The core and the adapters of the service use the SDK, and the SDK doesn't depend on them. Because the SDK is outside the hexagon, this is a simple dependency rule that ArchUnit can check.

The rest of the service, the hexagonal core and the web adapters, is generated once from the ZDL model with `zenwave-scripts.zw`, and then it is edited by hand. Its default layout places the AsyncAPI packages inside the hexagon, so `BackendApplicationDefaultPlugin` overrides `layout.asyncApiModelPackage`, `layout.asyncApiProducerApiPackage` and `layout.asyncApiConsumerApiPackage` to match the pom.

The SDK is generated only in Java. Kotlin services use it directly, as any other Java library.

#### Spring Cloud Stream or Spring Kafka

The generator has two sets of templates, and each service chooses one with the `templates` option of the plugin:

- `SpringCloudStream`, the default, generates producers on top of `StreamBridge` and consumers as `Consumer<Message<T>>` beans.
- `SpringKafka` generates producers on top of `KafkaTemplate` and consumers as `@KafkaListener` methods.

The generated interfaces are the same with both templates, so the handwritten code doesn't change. Arcadia uses both on purpose: Orders Checkout uses Spring Cloud Stream and Payments Processing uses Spring Kafka.

```xml
<!-- payments-processing-service-java/pom.xml -->
<asyncapi.templates>SpringKafka</asyncapi.templates>
```

With either library, the connection settings are written by hand in `application.yml`. AsyncAPI can't express things like `acks`, idempotence or the Avro serializers, and settings like the client id or the consumer group are usually application-wide, so ZenWave doesn't derive them from the contract. The [generator documentation](https://www.zenwave360.io/zenwave-sdk/plugins/asyncapi-generator/#configuring-spring-cloud-stream-bindings) explains the reasons in detail.

With Spring Cloud Stream, every channel needs a binding. Producer bindings are named after the channel with the `-out` suffix, and consumer bindings with `-in-0`. The `destination` of each binding is the topic address declared in the contract, the same topic that provisioning created. This is the configuration of Orders Checkout, with its four events from `asyncapi.yml` and the two it consumes from `asyncapi-client.yml`:

```yaml
spring:
  kafka:
    bootstrap-servers: ${KAFKA_BOOTSTRAP_SERVERS}
    properties:
      schema.registry.url: ${SCHEMA_REGISTRY_URL}
      specific.avro.reader: true
  cloud:
    stream:
      function:
        definition: payment-authorized-event-v1;stock-released-event-v1
      bindings:
        # asyncapi.yml: what Orders Checkout publishes
        order-created-event-v1-out:
          destination: orders-checkout.order-created.event.avro.v1
          content-type: application/*+avro
          producer:
            use-native-encoding: true
        stock-unavailable-event-v1-out:
          destination: orders-checkout.stock-unavailable.event.avro.v1
          content-type: application/*+avro
          producer:
            use-native-encoding: true
        order-confirmed-event-v1-out:
          destination: orders-checkout.order-confirmed.event.avro.v1
          content-type: application/*+avro
          producer:
            use-native-encoding: true
        order-cancelled-event-v1-out:
          destination: orders-checkout.order-cancelled.event.avro.v1
          content-type: application/*+avro
          producer:
            use-native-encoding: true
        # asyncapi-client.yml: what Orders Checkout consumes
        payment-authorized-event-v1-in-0:
          destination: payments-processing.payment-authorized.event.avro.v1
          group: orders_checkout
        stock-released-event-v1-in-0:
          destination: catalog-inventory.stock-released.event.avro.v1
          group: orders_checkout
```

The consumer group is the same `orders_checkout` that the client contract declares, so the READ ACLs and the retry and dead letter topics created by provisioning match the group the service runs with.

With Spring Kafka there are no bindings. The topic of each channel, and the group of each consumer, go under `app.kafka.topics`, keyed by the channel name:

```yaml
app:
  kafka:
    topics:
      payment-authorized-event-v1:
        topic: payments-processing.payment-authorized.event.avro.v1
      order-created-event-v1:
        topic: orders-checkout.order-created.event.avro.v1
        groupId: payments_processing
```

### Tests

The first tests are the drift detectors themselves, and they run on every pull request: validation and linting of the contracts, the compiler on the generated SDK, and `terraform plan` on the platform.

At the service level, each microservice can be tested in two ways.

#### Unit tests with an in-memory broker

Together with the SDK, the generator writes two more classes into `target/generated-sources/zenwave/src/test/java`, for every contract:

- `InMemoryOrdersCheckoutEventsProducer`, an implementation of the generated `OrdersCheckoutEventsProducer` interface that doesn't send anything to Kafka. It captures every message, payload and headers, and exposes them per operation.
- `EventsProducerInMemoryContext`, a small context that creates the in-memory producers and gives you a reference to each one, so tests and test configuration don't need to build them.

This is an excerpt of the generated in-memory producer of Orders Checkout:

```java
public class InMemoryOrdersCheckoutEventsProducer implements OrdersCheckoutEventsProducer {

    public List<Message> getOnOrderCreatedCapturedMessages() {
        return getCapturedMessages(onOrderCreatedBindingName);
    }

    public boolean onOrderCreated(OrderCreated payload, OrderCreatedHeaders headers) {
        Message message = MessageBuilder.createMessage(wrapNullPayload(payload), new MessageHeaders(headers));
        return appendCapturedMessage(onOrderCreatedBindingName, message);
    }
    // same for onStockUnavailable, onOrderConfirmed and onOrderCancelled...
}
```

Both are generated from the same contract as the real producer, so they change with it and these tests also break when the contract changes. Nobody writes or maintains a mock of the broker by hand.

A test can call the service and then check which events it published. The service is built by hand, without Spring, so these tests run in milliseconds. In Arcadia they live in [`OrdersCheckoutServiceTest`](https://github.com/arcadia-editions/orders-checkout-service-java/blob/main/src/test/java/com/arcadiaeditions/orders/checkout/core/application/OrdersCheckoutServiceTest.java), and they follow the same pattern as the [shopping cart example](https://github.com/ZenWave360/zenwave-playground/tree/main/examples/asyncapi-shopping-cart) of ZenWave Playground:

```java
class OrdersCheckoutServiceTest {

    ServicesInMemoryConfig context = new ServicesInMemoryConfig();
    OrdersCheckoutServiceImpl ordersCheckoutService = context.ordersCheckoutService();

    OrderRepositoryInMemory orderRepository = context.orderRepository();

    @BeforeEach
    void setUp() {
        context.reloadTestData();
    }

    @Test
    void startOrderCheckoutTest() {
        var input = new StartOrderCheckoutInput()
                .setCustomerId("customer-1")
                .setCustomerEmail("customer@example.com")
                .setPaymentMethodId("pm-1")
                .setCurrency("EUR")
                .setItems(List.of(new OrderItemInput().setSku("ARC-001").setQuantity(1).setUnitPrice(new BigDecimal("59.90"))))
                .setShippingAddress(new ShippingAddressInput().setName("Jane Doe").setCity("Madrid").setCountry("ES"));

        var order = ordersCheckoutService.startOrderCheckout(input);

        Assertions.assertNotNull(order.getId());
        Assertions.assertTrue(orderRepository.findById(order.getId()).isPresent());

        var producer = context.getEventsProducerInMemoryContext().ordersCheckoutEventsProducer();
        Assertions.assertEquals(1, producer.getOnOrderCreatedCapturedMessages().size());
        Assertions.assertEquals(0, producer.getOnStockUnavailableCapturedMessages().size());
    }
}
```

`ServicesInMemoryConfig` wires the service with an in-memory repository and with the in-memory producers from `EventsProducerInMemoryContext`.

#### Integration tests with Testcontainers and Docker Compose

The integration tests start the whole Spring Boot application against the real infrastructure: PostgreSQL, Kafka and Schema Registry, as declared in the `docker-compose.yml` of the service. A `DockerComposeInitializer` checks if those services are already running on your machine, for example from a `docker compose up`. If they are, it uses them. If not, it starts the same file with Testcontainers. The base test class only needs an annotation:

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("test")
@DockerComposeInitializer.EnableDockerCompose
public abstract class BaseWebTestClientTest {
    // ...
}
```

In Arcadia, [`OrdersCheckoutApiIntegrationTest`](https://github.com/arcadia-editions/orders-checkout-service-java/blob/main/src/test/java/com/arcadiaeditions/orders/checkout/adapters/web/OrdersCheckoutApiIntegrationTest.java) extends this base class. It calls the REST API, and the events go through Kafka and Schema Registry with the same serializers as in production.

## Governance built to last

I started with the problem behind all the others: governance based on policies fades after two or three years, because it depends on people remembering and checking. Arcadia doesn't remove the rules, it moves them into the pipelines, where they run every time without anybody having to remember them.

![AsyncAPI and Avro as the source of truth, with the Kafka platform and the application code kept aligned over the years](/assets/articles/arcadia-editions/014-async-api-governance-built-to-last.png)

The rule about consumers is a good example of what that means in practice. Nobody has to keep a list of who reads from which topic, and nobody has to check that the list is up to date. A team that wants to consume an event adds the channel to its client contract, because otherwise it doesn't get permission to read. From that same declaration the pipelines create:

- the read ACL and the consumer group
- the retry and dead letter topics
- the consumer entry in the manifest, and from there in the EventCatalog and in ZenWave Platform

The teams just do their normal work. In 3, 5 or 7 years the contracts and the platform will still describe the same system, and nobody had to make a special effort for it.

The case study with all the technical details is on [asyncapi.com](https://www.asyncapi.com/casestudies/arcadiaeditions) *(being published)*, and all the code is in the [arcadia-editions GitHub organization](https://github.com/arcadia-editions).
