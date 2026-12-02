---
title: "Arcadia Editions: the full user journey"
summary: "This is a full user journey, in 15 posts, into AsyncAPI governance for Event-Driven Architectures, from Event Storming to AsyncAPI and Kafka in production, using Arcadia Editions, a complete fictional company."
date: 2026-12-02
tags:
  - eda
  - asyncapi
  - governance
  - ddd
  - zenwave
featured: false
featuredImage: assets/articles/arcadia-editions/arcadia-editions-the-full-user-journey.webp
featuredImageAlt: "AsyncAPI Governance: A User Journey. Arcadia Editions shown as a board game whose path goes from the contracts through the pipeline to Kafka, EventCatalog and ZenWave."
readingTime: "4 min read"
lang: en
draft: false
disclaimer: arcadia
---

Arcadia Editions is a company I made up to lab-test some ideas around AsyncAPI governance, with an unexpected plot twist. It's an e-commerce company with a business flow complex enough to showcase Event-Driven governance.

It was designed using two domain-specific languages that later became the specification format used to build several separate implementations.

But this post is not about SDD or the implementation, but about the user journey to build an API governance that lasts.

## 1. Discover the business

**[Meet Arcadia Editions: The Fictional Company I Built to Explore Event-Driven Architecture](/articles/arcadia/001-meet-arcadia-editions/)**  
A fictional company I built to explore Event-Driven Architecture on the open(source). A limited edition board game retailer, complex enough to make the decisions interesting. This series is a user/developer journey around AsyncAPI governance (and as a surprising plot-twist, Spec-Driven Development from Domain Models)

**[DDD Problem Space vs Solution Space](/articles/arcadia/002-ddd-problem-space-vs-solution-space/)**  
Before building anything, first understanding the difference between the problem space (your client's problem) and the solution space (your business proposal).

**[Event Storming Arcadia Editions: Discovering the Order Flow](/articles/arcadia/003-event-storming-arcadia-editions/)**  
EventStorming is about business and technical experts discussing business facts (not technology) and their chronology.

## 2. Write it down as models

**[From Event Storming to ZFL: Translating Business Flows into Code](/articles/arcadia/004-from-event-storming-to-zfl/)**  
Want to digitalize EventStorming sessions so they are not lost as forgotten Miro boards or wall pictures? I have designed a custom DSL for design-level around EventStorming policies, the business rules that connect business facts (Events) with the next actions (Commands).

**[From Events to Bounded Contexts: Finding Arcadia Editions' Architecture](/articles/arcadia/005-finding-bounded-contexts/)**  
Now it's time to split the solution space of your business around those objects that act as centers of gravity (aggregates).

**[Completing the ZFL: From Bounded Contexts to Systems](/articles/arcadia/006-from-bounded-context-to-zfl-systems/)**  
This step is just about configuring which system/service your EventStorming commands belong to.

**[From ZFL to ZDL: AI-Assisted Domain Model Scaffolding](/articles/arcadia/007-from-zfl-to-zdl-ai-assisted-domain-model-scaffolding/)**  
We got the business flow modeled. Now it's time to drill down into designing each of those services, but why create their model files by hand, when we can ask an agent to create a nice draft version for us? We even have an agent 'skill' for that.

**[Domain Modeling with ZDL: Aggregates, Commands, Events, and State Machines](/articles/arcadia/008-state-machines-in-domain-modeling/)**  
Domain aggregates: everything is about clusters of data, invariants... and state machines. This post is about modeling your domain to the service level.

## 3. Contracts as products

**[DSL Modeling for APIs: Generate OpenAPI and AsyncAPI from ZDL](/articles/arcadia/009-dsl-modeling-for-apis-generate-openapi-and-asyncapi-from-zdl/)**  
Friends don't let friends write YAML by hand. We can generate the OpenAPI and AsyncAPI files from ZDL using a deterministic cli (or ask an agent if you're 'feeling lucky')

**[Treat Your Domain Models and APIs as Products](/articles/arcadia/010-treat-your-service-apis-as-products/)**  
Treat your APIs as products. Nothing new here, but an important part of this user/developer journey, don't miss it.

## 4. The whole picture

**[The Master YAML: A Manifest of Your Entire Architecture](/articles/arcadia/011-master-yaml-architecture-manifest/)**  
With five services nobody sees the 'big picture' anymore. `zenwave-architecture.yml` is the centralized file that points to every domain, service and contract. Let your agents and tools use it. But do not edit it by hand, let the pipeline automate that.

**[Arcadia Architecture Manifest meets Event Catalog](/articles/arcadia/012-arcadia-architecture-manifest-meets-event-catalog/)**  
EventCatalog was an opensource project at the time of writing this. This post is about how to generate a full website from the same architecture manifest we saw in the previous post.

## 5. Platform and governance

**[Provisioning Infrastructure with Terraform from AsyncAPI](/articles/arcadia/013-infrastructure-provisioning-asyncapi-terraform/)**  
Provisioning your infra from your API and avoid duplication and drift. This is about using AsyncAPI to provision Kafka via Terraform, automatically in your pipeline.

**[AsyncAPI Governance Built to Last](/articles/arcadia/014-async-api-governance-built-to-last/)**  
Automation and avoiding duplication: how to keep your APIs, infra and application code in sync (forever).

## If you only read one

**[Arcadia Editions: An OpenSource AsyncAPI Governance Case Study](/articles/arcadia/015-arcadia-editions-asyncapi-governance-case-study/)**  
The whole Arcadia governance story in one article, from the problems to the pipelines. If you only read one article of the series, make it this one.

Everything is open source, the models, the services and the pipelines, so you can [clone it and run it](https://github.com/arcadia-editions).
