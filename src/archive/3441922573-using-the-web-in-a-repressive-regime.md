---
title: "Using the web securely in a repressive regime"
date: 2011-02-22T09:11:00Z
url: /post/3441922573/using-the-web-in-a-repressive-regime
layout: layouts/legacy-post.vto
templateEngine: [md]
legacy:
  id: "3441922573"
  type: "regular"
  slug: "using-the-web-in-a-repressive-regime"
  format: "markdown"
  title_derived: false
tags: ["security", "repression", "tor", "silc"]
---

<p>Two nights ago I got an email from a friend in a country not so far from Egypt.  He/she was considering trying to help document and raise awareness of brutal government repression and was worried about being tracked down (and possibly much worse) when using the web.</p>

<p>I spoke to <a href="http://tav.espians.com/">Tav</a>, who knows a great deal about decentralised systems and web anonymity.  He explained things to me, which I shared with my friend and summarised in <a href="http://twitter.com/#!/thruflo/status/39043719487438849">a tweet</a>:</p>

<p><a href="http://twitter.com/#!/thruflo/status/39043719487438849"><img src="/media/legacy/3441922573/tumblr_lgzo0lCzCr1qbuf8b.png" alt=""/></a></p>

<p>I thought I&rsquo;d follow up with a blog post to explain to anyone who is using the web in a repressive regime what the risks are and what they can do to avoid being identified and having their communications hacked.   This post is not the final word on the topic: I&rsquo;m far too badly informed to write that.  Instead, it tries to explain things relatively simply for a non-technical reader.</p>

<!-- more -->

<p>When you use the web, there are three things you must bear in mind:</p>

<ol>
<li>encrypt your information</li>
<li>use a secure network</li>
<li>you&rsquo;re still taking a huge risk</li>
</ol>

<p>The rest of this post explains these three points in more detail.  You can also skip to the <a href="#actions">Summary of recommended actions</a>.</p>

<h3>Encrypting your information</h3>

<p>When you send something across the Internet, it&rsquo;s simple to intercept and read it without you knowing.  This applies to everything: email, instant messaging, videos, documents, you name it, if you send it across the Internet, someone can sit in between you and your intended recipient and read it.</p>

<p>You can stop this happening by using a secure connection that&rsquo;s encrypted, turning the information sent through it into gobbledygook until it gets to the intended recipient.  When you&rsquo;re using the web, this means connecting to websites using an address that starts with <a href="http://en.wikipedia.org/wiki/HTTP_Secure">https://</a>.  If you&rsquo;re uploading or downloading files using FTP, you need to use <a href="http://kb.iu.edu/data/akqg.html">sftp://</a>.</p>

<p><br/>
<a href="https://encrypted.google.com/"><img src="/media/legacy/3441922573/tumblr_lgzp7r8Kjg1qbuf8b.gif" alt=""/></a></p>

<p>For example, you can use a secure version of Google at <a href="https://encrypted.google.com/">https://encrypted.google.com/</a> and you can secure your email using <a href="https://mail.google.com">https://mail.google.com</a> and / or by <a href="http://mail.google.com/support/bin/answer.py?hl=en&amp;answer=13287">configuring your email client to use SSL</a> when sending and receiving mail.</p>

<p>However, there are a whole range of gotchas.  First up, with email, just because you&rsquo;re securing your mail doesn&rsquo;t mean your recipient is.  If you&rsquo;re relying on secure email, make 100% sure all recipients are setup securely.  Or use <a href="https://www.hushmail.com/">https://www.hushmail.com/</a></p>

<p>Secondly, with the web, it&rsquo;s very easy to send some requests using unsecured connections.  If you&rsquo;re serious about this, you should browse the web using Firefox, following these steps:</p>

<ul>
<li>either <a href="http://www.mozilla.com/firefox/">install a new version of Firefox</a> or, if you already have one, <a href="http://browserland.com/how-to/restore-firefox-default-settings-without-uninstalling-it/">reset your existing version</a></li>
<li>either disable or simply never install any third party plugins like Flash or Java</li>
<li>install and enable the <a href="https://www.eff.org/https-everywhere">https-everywhere</a> and <a href="https://addons.mozilla.org/en-US/firefox/addon/noscript/">noscript</a> Firefox extensions</li>
<li><a href="http://support.mozilla.com/kb/enabling%20and%20disabling%20cookies">disable cookies</a></li>
<li><a href="http://geekace.com/open-firefox-3-5-in-private-mode-by-default.html">enable private browsing by default</a> (and always browse in private browsing mode)</li>
<li>when visiting a website, always check for the &ldquo;lock&rdquo; icon on the status bar that shows that you are on a secured web site (unless you&rsquo;re using Firefox 4, in which <a href="http://ssl.entrust.net/blog/?p=398">it has disappeared</a>, sigh) plus if the lock icon has a little &ldquo;i&rdquo; symbol which says &ldquo;Warning: Contains unauthenticated content&rdquo; then close the site immediately and don&rsquo;t go back</li>
<li>use another browser for your &ldquo;normal&rdquo; web use</li>
</ul>

<p><a href="http://silcnet.org/"><img src="/media/legacy/3441922573/tumblr_lgzp9jfa1Z1qbuf8b.jpg" alt=""/></a></p>

<p>Thirdly, normal instant messaging is just not secure.  Stop using Skype or MSN or whatever you&rsquo;re using and get everyone you&rsquo;re talking to to install and use <a href="http://silcnet.org/">SILC</a>.  It&rsquo;s secure.  Your existing chat software isn&rsquo;t.</p>

<h3>Using a secure network</h3>

<p>As we&rsquo;ve seen above, you need to use a secure connection to protect your information from being intercepted.  However, whilst you can encrypt (i.e.: turn into gobbledygook) the information you send, you can&rsquo;t encrypt your Internet address or the Internet address you are sending the information to.  This means that you are vulnerable to tracking and traffic analysis.</p>

<p>For example, if you post a video to YouTube or a message to Twitter, you could be identified as its author, even if you published using an anonymous account through a secure connection.  Equally, if you regularly communicate with other people, sophisticated traffic analysis can identify you as being part of a network of activists.</p>

<p><a href="http://www.torproject.org/"><img src="/media/legacy/3441922573/tumblr_lgzpcscaBg1qbuf8b.png" alt=""/></a></p>

<p>Fortunately, there is a tool, called <a href="http://www.torproject.org/">Tor</a>, that you can use to make it very hard for people to see where you are connecting to or to trace you as the source of something.  Tor routes all of your traffic through a network of secure tunnels.  This means that someone watching your traffic and the traffic coming into, say, YouTube, will have a very very hard job to match them up.</p>

<p>Read the documentation on <a href="http://www.torproject.org/docs/documentation.html.en">how to install it here</a>.  Follow all the steps, including configuring Firefox to use Tor.  Then when you browse the web using Firefox (as discussed above) enable Tor using the Torbutton.</p>

<p>If you&rsquo;re really serious about this stuff, it&rsquo;s probably worth getting stuck into <a href="https://trac.torproject.org/projects/tor/wiki/TheOnionRouter/TorifyHOWTO">the hard core documentation about using Tor with other applications</a>.  This includes <a href="https://trac.torproject.org/projects/tor/wiki/TheOnionRouter/TorifyHOWTO/IrcSilc#SILC">using Tor with SILC</a>.  As it says, &ldquo;Combining Tor and SILC might be one of the safest ways to communicate with someone over the Internet&rdquo;.  You might also find <a href="http://janusvm.com/">http://janusvm.com/</a> and <a href="http://www.privoxy.org/">http://www.privoxy.org/</a> useful.</p>

<p>If it&rsquo;s too complicated, find someone who can help you.  Worst case, you might find someone on <a href="http://www.espians.com/irc-chat-on-esp.html">#esp</a> who will be willing to give you a few pointers.</p>

<h3>You&rsquo;re still taking a huge risk</h3>

<p>So, you&rsquo;re encrypting your information and using a secure network.  Leaving aside the risks that you get the configuration wrong or the snoopers are way more sophisticated that I can even comprehend, you&rsquo;re still wide open.</p>

<p><a href="http://www.apple.com/downloads/macosx/system_disk_utilities/permanenteraser.html"><img src="/media/legacy/3441922573/tumblr_lgzpkiKpNB1qbuf8b.jpg" alt=""/></a></p>

<p>For example, there&rsquo;s the information on your hard drives.  One remedy is to delete using a permanent erase tool that overwrites the data lots of times (for <a href="http://eraser.heidi.ie/">Windows</a>, <a href="http://www.apple.com/downloads/macosx/system_disk_utilities/permanenteraser.html">Mac</a> or <a href="http://wipefreespace.sourceforge.net/">Unix</a>).  However, at some point you&rsquo;ll actually need the files and you can&rsquo;t delete what you&rsquo;re currently working on.</p>

<p>More fundamentally, there&rsquo;s the information in the content you distribute.  Like your email, so carefully encrypted and routed through Tor, just sat there, all plain text and decrypted in your friend&rsquo;s inbox.  Your friend who just got arrested.  Who just got tortured to reveal their password.  To reveal your name.</p>

<p>When it comes down to it, there&rsquo;s only so far you can go through a network of secure tunnels.  At some point, you&rsquo;re going to need your content to surface and at that point, you&rsquo;re as vulnerable as ever.</p>

<h3 id="actions">Summary of recommended actions</h3>

<p>Encrypt your information:</p>

<ul>
<li>when browsing lock Firefox down and always use <a href="http://en.wikipedia.org/wiki/HTTP_Secure">https://</a></li>
<li>when using FTP to share files, always use <a href="http://kb.iu.edu/data/akqg.html">sftp://</a></li>
<li>secure your email or use <a href="https://www.hushmail.com/">https://www.hushmail.com/</a></li>
<li>use <a href="http://silcnet.org/">http://silcnet.org/</a> to communicate</li>
</ul>

<p>Use a secure network:</p>

<ul>
<li><a href="http://www.torproject.org/docs/documentation.html.en">install Tor</a></li>
<li><a href="https://trac.torproject.org/projects/tor/wiki/TheOnionRouter/TorifyHOWTO">configure it</a> to work with the applications you use</li>
<li>ask for help if it&rsquo;s too complicated</li>
</ul>

<p>You&rsquo;re still taking a huge risk:</p>

<ul>
<li>don&rsquo;t leave files lying around (securely erase them)</li>
<li>limit the size of your network</li>
</ul>

<p>Good luck.</p>
