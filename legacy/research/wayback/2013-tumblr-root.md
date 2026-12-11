---
title: "James Arthur's personal blog."
site: "web.archive.org"
source: "https://web.archive.org/web/20131220113629id_/http://thruflo.com:80/"
domain: "web.archive.org"
description: "Hi, I'm James Arthur, aka @thruflo. I'm a geek generalist, based in London. Email thruflo@gmail.com if you'd like to get in touch."
word_count: 2690
---

![](https://www.youtube.com/watch?v=Mlt6kaNjoeI)

Alastair Pavan from [WikiHouse](http://wikihouse.cc/) often quotes John Maynard Keynes as saying:

> "It is easier to ship recipes than cakes and biscuits"

I want to argue that the *interpretation* of these recipes (the “eval” part of the read-eval-print loop) is — far more than the usual hype — what’s really interesting about distributed manufacturing.

[Read More](http://thruflo.com/post/56330542825/inside-the-distributed-manufacturing-repl)

[New research](http://www.insidescience.org/content/physicist-proposes-new-way-think-about-intelligence/987) builds directly on the Schrödinger, Stuart Kauffman canon to derive not just life but intelligence from entropy. In [What is Life?](http://en.wikipedia.org/wiki/What_Is_Life%3F), Schrödinger defines life in thermodynamic terms, i.e.: entropy (or disorder). In [At Home in the Universe](http://www.amazon.com/At-Home-Universe-Self-Organization-Complexity/dp/0195111303) Kauffman shows how order spontaneously emerges to create life. Now, Alexander Wissner-Gross (aka [@alexwg](http://twitter.com/alexwg)), *"a physicist at Harvard University and the Massachusetts Institute of Technology"*, [has published research](http://www.insidescience.org/content/physicist-proposes-new-way-think-about-intelligence/987) showing how intelligence emerges from the goal of maximising entropy.

> The researchers developed a software engine, called Entropica … In one test, the researchers presented Entropica with a situation where it could … move a cart to balance a rod standing straight up in the air. Governed by simple principles of thermodynamics, the software responded by displaying behavior similar to what people or animals might do, all without being given a specific goal for any scenario.
> 
> Entropica’s intelligent behavior emerges from the “physical process of trying to capture as many future histories as possible,” said Wissner-Gross. Future histories represent the complete set of possible future outcomes available to a system at any given moment.
> 
> Wissner-Gross calls the concept at the center of the research “causal entropic forces.” These forces are the motivation for intelligent behavior. They encourage a system to preserve as many future histories as possible. For example, in the cart-and-rod exercise, Entropica controls the cart to keep the rod upright. Allowing the rod to fall would drastically reduce the number of remaining future histories, or, in other words, lower the entropy of the cart-and-rod system. Keeping the rod upright maximizes the entropy.
> 
> "The universe exists in the present state that it has right now. It can go off in lots of different directions. My proposal is that intelligence is a process that attempts to capture future histories," said Wissner-Gross.

If this is right, then the same force that creates life — the intentionality of physical systems to minimise order *within* the body — also leads to intelligence — the intentionality to maximise order *outside* the body. Every action has an equal and opposite reaction.

Intelligence and life are two sides of the same coin.

[Nginx](http://nginx.org/) is the obvious front-end web server for non-blocking web applications. However, Nginx doesn’t currently support [WebSockets](http://www.websocket.org/) (at the time of writing the feature is on [their roadmap](http://trac.nginx.org/nginx/roadmap) with *"No date set"*).

You [can compile Nginx with the tcp module](http://www.letseehere.com/reverse-proxy-web-sockets) to proxy WebSocket and HTTP traffic to different backends. However, as well as introducing the manual compilation step, this also requires running multiple web applications (for example, your main app on one port and your WebSocket handlers on another).

A more elegant solution is to put Nginx in front of your backend web application and [Varnish](https://www.varnish-cache.org/) in front of Nginx. Varnish can then be [configured to pass WebSocket traffic directly to your backend](https://www.varnish-software.com/blog/browsers-html5-websocket-varnish-cook-thief-his-wife-her-lover) whilst sending the rest of the traffic to Nginx. This allows you to run a single backend server that handles WebSockets and HTTP traffic on the same port without patching Nginx.

[Read More](http://thruflo.com/post/23226473852/websockets-varnish-nginx)

There’s about as much point producing a finance plan for a lean startup as there is writing a post-graduation CV for a toddler. Pretty obvious, right? Except it’s completely wrong: lazy, convenient thinking that misunderstands the relation between numbers and visibility.

We all know that a startup is a search for a business model and that in a startup, visibility is often extremely limited. How can you possibly make financial predications when you don’t even know what your value proposition is? Well, the answer is that you can, you should and that it’s actually very simple once you understand the role different numbers play and how they fit together.

[Read More](http://thruflo.com/post/22449616494/lean-business-planning)

Here’s a powerful new way of looking at the world — and one that’s exceptionally relevant for people building communities or designing social interactions. I quote from the introduction to [Wired for Culture](http://www.amazon.com/Wired-Culture-Natural-Cooperation-ebook/dp/B006VXNKCK) by Mark Pavel, head of the Evolution Lab at Reading University:

> I want to call these tribal groups *cultural survival vehicles*. … Richard Dawkins in *The Extended Phenotype* coined the term *vehicles* to describe structures that carry *replicators*. … Putting these two ideas together, we can see that replicators (think of genes) exert their effects on the external world, and thereby influence the likelihood that they will survive, through the vehicles (think of your body) they build. The distinction between replicators and vehicles is important because it reminds us that an animal’s body is merely a temporary structure built by its genes to promote their survival and reproduction. …
> 
> When I use the term *cultural survival vehicles*, it is to capture the idea that our species evolved to build, in the form of their societies, tribes, or cultures, a second body or vehicle to go along with the vehicle that is their physical body. Like our physical bodies, this cultural body wraps us in a protective layer, not of muscles and skin but of knowledge and technologies, and … gives us our language, cooperation, and a shared identity. We are the actors that produce this vehicle, behaving almost like individual genes clamouring inside it to exert our effects on the outside world, and influencing *our* likelihood of surviving. Our nature is wrapped up in the strategies we evolved and now deploy to make the cultural survival vehicle work for us. …
> 
> The essential balancing act of human societies is that they will normally work best when everyone pulls together, but at any given moment what is best for you might differ from that which is best for your group. Our psychology is the outcome of this balancing act. It is the set of temperaments geared towards using our cultural vehicles to promote our individual survival in a world full of others like ourselves.

Culture is a phenomenal evolutionary advantage. Because of this, we’ve adapted to be exceptionally receptive to it. Our rich social and cultural landscape is made of interwoven vehicles we’re programmed to create, join, pilot and abandon. A theory which maps precisely to the real world, as far as I understand it.

[newschallenge](http://newschallenge.tumblr.com/post/19403476217/belive-at):

> ### 1\. What do you propose to do? \[20 words\]
> 
> Build a citizen journalism platform where the crowd direct the news.
> 
> ### 2\. Is anyone doing something like this now and how is your project different? \[30 words\]
> 
> OpenIDEO is a structured platform where the crowd can solve social problems.
> 
> Twitter is a…

> Whoever takes the decisions bears the risk.

A simple principle for pricing risk into development projects. Whoever makes feature decisions and signs off on implementation should carry the risk of scope creep or non delivery.

As an agency or a developer, you can provide fixed cost development budgets but only when you decide what’s in or out and what done looks like. (More accurately, you decide on done, done done and done done done). Where it’s not appropriate for you to own the delivery decisions, it’s not constructive for you to bear the risk.

After all, as the great command line in the sky says, with power comes responsibility…

jQuery is the de-facto library for the web, installed on 85% of websites. There are calls for the last few major release versions to be shipped in all major browsers. However, look what just came along. Two way data binding in the form of [\<angular /\>](http://angularjs.org/), [Ember.js](http://www.emberjs.com/) and friends. Suddenly the very thing that jQuery is so good at, DOM manipulation, is abstracted out of the picture.

The lesson, which we all know, is that change comes not from beating the incumbent at their own game but from focusing on what’s going to make their strength redundant. The interesting thing I’ve just realised is that the Internet makes communication redundant.

So far, the main impact of the Internet has been to change the way we communicate. However, the real shift is towards **a pervasive web where information is implicit**. Just as \<angular /\> abstracts out DOM manipulation, implicit information abstracts out whole tranches of activity. Communication, for so long the core skill of successful brands, people and organisations becomes entirely irrelevant.

It may be tempting to view a future of no communication as a land of the blind where the one eyed man is king. In a world with no marketing, surely the business that buys ads will thrive? However, this misses the pivotal cultural shift. As HG Wells [illustrated so well](http://en.wikipedia.org/wiki/The_Country_of_the_Blind), people’s behaviour is governed by the culture they operate in.

Ours has [already changed](http://www.good.is/post/a-happy-flourishing-city-with-no-advertising/), forever.

I was chatting with [@h4rrydog](http://twitter.com/h4rrydog) a couple of days ago about the best tools to collaborate “internally”, i.e.: between ourselves and with ad hoc teams of other people. Every man and his dog has their preferred workflow but I just setup one that’s so delightful I can’t help but share it.

The setup is to use a Google Apps email address (n.b.: [#](http://www.squidoo.com/how-to-manage-multiple-gmail-accounts)) with [Do.com](http://do.com/). The workflow is to use the little gadget Do.com installs into your gmail interface to turn emails into tasks. The task title is autocompleted with the email subject. There’s a small link to populate the task description with the email body and autocomplete widgets to assign the task to a person, a project and a due date.

![Alt text](http://i.imm.io/f7nx.png)

It’s zen. Try it a couple of times. Headspace zero.

I’ve released a Python package called [pyramid\_assetgen](http://github.com/thruflo/pyramid_assetgen) that helps integrate Tav’s [Assetgen](http://github.com/tav/assetgen) static build tool with the [Pyramid](http://pypi.python.org/pypi/pyramid) web application development framework. As the docs say:

> Using it allows you to code in languages (like CoffeeScript and SASS) that compile to JavaScript and CSS, swapping between a refresh-the-page-to-see-changes development environment and an optimal HTTP caching production setup — without ever having to change any of the code in your Pyramid application.

![](http://static.thruflo.com/dominatrix.jpg)

When I first heard about the [BBC’s Sherlock](http://www.bbc.co.uk/programmes/b00t4pgh), my heart sank. Talk about flogging a dead horse.

> Sherlock Holmes and Dr Watson’s adventures in 21st Century London. A thrilling, funny, fast-paced contemporary remake of the Arthur Conan Doyle classic.

Last night, I watched it for the first time. It was exceptionally good. Bursting with character and rapier dialogue. The problem was that no matter how engrossing the drama, I kept being jolted out of my suspension of disbelief by the tenuous clips dropped in to reiterate the plot.

There is a scene where Sherlock cracks the code to a particularly alluring dominatrix’s safe. The code we see him entering immediately explains how he does it (spoiler alert: it’s her vital measurements). However, just to make sure that every viewer gets it, the dialogue has to lapse from rapier into journeyman so the dominatrix can laboriously explain this to Dr Watson. Later on, they parachute in a remarkably artificial clip where Sherlock summarises the entire plot, for no reason whatsoever, to two henchmen driving him to the airport.

I mention this because it illustrates the difference between mass media and the web. (As with most years) it’s widely predicted that in 2012, TV and the Internet will *really* converge. We’ll have [Dropbox logos](http://www.wired.com/epicenter/2011/12/backdrop-dropbox) on our flat screens and [our iPad alongside the remote](http://zeebox.com/). TV that puts the user in control of what they watch and how they watch it. The joy of which is that viewers who get the plot first time round needn’t suffer the tedium of its reiteration.

[Read More](http://thruflo.com/post/15455625970/dominatrix-and-the-missing-tools)

Back this morning after a break in Croatia and Prague. While I deliberately left my computer at home, my information addiction was strong enough to have me peeking regularly at my phone.

The best post I read was [Everything is a Service](http://www.dachisgroup.com/2011/11/everything-is-a-service/), on the shift to a service oriented economy. I also enjoyed this clearly written reminder on [the different ways to go viral](http://techcrunch.com/2011/12/26/eight-ways-go-viral/).

Cory Doctorow’s keynote on [The Coming War on General Computation](https://github.com/jwise/28c3-doctorow/blob/master/transcript.md), in tandem with the whole SOPA drama, seems to have re-energised the fight for freedom on the Internet. I don’t know about you but I did enjoy witnessing GoDaddy’s karmic reward for the appalling UX they’ve inflicted on us for all these years.

Now we’re officially in the year of the Dropbox clone, [Insync](http://thenextweb.com/apps/2011/12/30/forget-dropbox-insync-is-your-google-docs-loving-alternative-and-its-free/) landed with Google Docs integration. [Gitdocs](https://github.com/bazaarlabs/gitdocs) kicked off the open source alternative beauty parade. Sit back and enjoy.

Other open source projects I liked the look of were [TouchDB](https://github.com/couchbaselabs/TouchDB-iOS) and this [Node.js JavaScript sandbox](https://github.com/gf3/sandbox). [Schedulables](http://schedulabl.es/) seemed like a good idea and [Quicksand](http://quicksand.co.in/) looked like a company worth keeping an eye on.

Beyond that I mainly got myself irrevocably confused by reading [The Time-traveller’s Guide to Medieval England](http://www.ianmortimer.com/books/TTGME/writingTTGME.htm) whilst exploring Prague with a Lonely Planet guide. Czech culture and that of fourteenth century England will now, for me, be forever hazily intertwined.

This post is about a user interface pattern, a common use case for it and an example implementation. The pattern is adding an extra dimension to a timeline. The use case is showing results that are both recent *and* nearby. The [example implementation](https://github.com/thruflo/proximity-example) uses a slider widget and an adequate-result-volume algorithm.

When you have 1000 messages and you want to prioritise the best 50 to display, sort is the most common pattern. If the user is interested in the latest messages, sort by most recent. If they want to see the messages other users found interesting, sort by a metric like views or rating. However, the web is increasingly about real time data. Developers are [processing streams](https://github.com/nathanmarz/storm/wiki/Tutorial) and modelling [tubes instead of tables](http://www.thoonk.com/). It rarely makes sense to display real time data in any order apart from most recent. So, what do you do when you want to prioritise by another dimension, like proximity or rating?

[Read More](http://thruflo.com/post/13978467678/filter-by-proximity)

[Togethr](http://togethr.at/) is an app platform and social marketplace with aspirations to become a social economy. Why, you might ask, do we need a new social economy? Because to treat an illness you go to the cause.

Ever since Keynes, governments have borrowed money to stimulate growth in order to protect jobs. The cause of the economic crisis is not debt but instead the need for job security. Job changes are like earthquakes, they can shatter a life. If job losses were not so shattering, we would not need to borrow to ensure they don’t happen. (Nor would we need to be so nervous about the day of reckoning when the credit runs out).

We smooth quakes by inducing small shifts. When vocational shifts are on the scale of project or task there is no need for *job* security. Togethr provides a means to earn a crust without having to have a job, a contract or, for that matter, permission. Social security without the tax burden or disincentive to work.

I’ve been part of the team behind [WikiHouse](http://www.wikihouse.cc/). It’s a fascinating project that points to a future where the Internet disrupts manufacturing.

[![](http://media.tumblr.com/tumblr_lrbafz4Flj1qbuf8b.png)](http://www.wikihouse.cc/)

[WikiHouse](http://www.wikihouse.cc/) is an open source construction set. A standard for designing houses that can be made using CNC milling technology. On one level you can download, print and assemble ready-designed houses. On the other you can tweak, share and combine componentised designs.

Micro-processing technology moved computing from the university to the pocket. CNC milling and 3D printing are digital fabrication technologies moving manufacturing from the factory to the garage.

[![](http://media.tumblr.com/tumblr_lrbayctiqd1qbuf8b.png)](http://en.wikipedia.org/wiki/Internet_of_Things)

As access to the hardware opens up, the number of people experimenting will increase. We’ve seen in software that, with the right infrastructure, open source will rapidly outstrip proprietary design. Architecture and product design is currently done in silos, without the serendipity of the pull request.

Those sectors will inevitably be disrupted. As [The Guardian said](http://www.guardian.co.uk/artanddesign/2011/sep/06/korea-design-biennial-gwangju) about [WikiHouse](http://www.wikihouse.cc/):

> "Such open platforms, using the creative commons, are one of the major forces that will change our conception of design in the near future."

If you’re interested in getting involved, [00:/](http://www.architecture00.net/) are organising a series of [community events](http://www.wikihouse.cc/community).

← Newer • [Older →](https://web.archive.org/page/2)

Page 1 *of* 5