// E.G.O.: this site's settings and data. The shared code, ../shared/app.js, reads SITE; the
// notes at the top of that file say where each kind of file goes.
const SITE = (() => {
  // Further reading on an issue, listed under its scans: { src, title, url }, and video: the
  // YouTube id for a video to play there.
  const cbr = (no, date) => ({
    src: "CBR · The Guide to the Guide to Comics, by Gene Kendall", title: `Wizard #${no} (${date})`,
    url: `https://www.cbr.com/the-guide-to-the-guide-to-comics-wizard-${no}-${date.toLowerCase().replace(" ", "-")}/`
  });
  // Cartoonist Kayfabe (Ed Piskor and Jim Rugg) go through each issue on YouTube
  const kayfabe = (id, title) => ({ src: "Cartoonist Kayfabe · YouTube", title, url: `https://www.youtube.com/watch?v=${id}`, video: id });

  return {
    issues: { first: 27, last: 52, from: [1993, 11] },   // Wizard #27 to #52, one a month from November 1993
    column: "ego",                     // the column's files: content/wizard-027-ego.md, img/wizard-027-ego-1.webp
    email: "davidtkeogh@gmail.com",    // the correction form gives people this address
    words: {
      kicker: "E.G.O. column",         // an issue's title, until its column is transcribed
      page: "E.G.O. page",             // under a scan of the column: "E.G.O. page 1"
      picture: "E.G.O. picture",       // under a picture cut from it that the text doesn't show: "E.G.O. picture 1"
      column: "Column",                // in search results and the correction form
      columns: "columns",              // under the masthead: "26 columns"
      noColumn: "The column text for this issue hasn't been transcribed yet.",
      noLetters: "None of the letters in this issue seem tomention Todd or E.G.O., so they aren't transcribed.",
      search: "Search the columns and letters (e.g. Spawn, Image, John Byrne, Peter David, Rob Liefeld)",
      correction: "E.G.O. archive correction"   // the correction email's subject
    },
    // Pages of text, linked from the footer: #sources shows content/sources.md
    pages: [{ id: "sources", title: "Sources" }],
    // Pages of letters, with a tile after the issues: #todd-letters shows content/todd-letters.md
    extras: [{ id: "todd-letters", heading: "After E.G.O.", title: "Todd in the letters",
               img: "img/wizard-077-p019-sm.webp", alt: "Wizard #77 letters page with Todd McFarlane's letter" }],
    links: {
      27: [cbr(27, "November 1993"),
          kayfabe("W9N5_8uL1D8", "Wizard Magazine 27, November 1993")],
      28: [{ src: "Chris Pearce (blog)", title: "Thrift store finds: Wizard: The Guide to Comics #28", url: "https://chrispearce.wordpress.com/2012/03/24/thrift-store-finds-wizard-the-guide-to-comics-28/" },
          kayfabe("mOwqahxJf4U", "Wizard Magazine issue 28! A live episode!"),
          kayfabe("vqjTvQ0y534", "Wizard Magazine 28 part 2")],
      29: [cbr(29, "January 1994"),
          kayfabe("M7L2vwJ-_mQ", "Wizard 29, January 1994")],
      30: [cbr(30, "February 1994"),
          kayfabe("zh-4-1heUIc", "Wizard Magazine 30 February 1994")],
      31: [kayfabe("r2uKorAVuzM", "Wizard Magazine issue 31, March 1994")],
      32: [kayfabe("EsQOaNL_vzE", "WIZARD 32 April 1994")],
      33: [cbr(33, "May 1994"),
          kayfabe("t_5T-SVmL6M", "Wizard Magazine 33, May 1994")],
      34: [cbr(34, "June 1994"),
          kayfabe("Pq25uxpfVNk", "Wizard 34 June 1994")],
      35: [kayfabe("1t5wb4avCl4", "Wizard Magazine 35, July 1994")],
      36: [cbr(36, "August 1994"),
          kayfabe("JLjryKq4ZLk", "Wizard 36 August 1994")],
      37: [cbr(37, "September 1994"),
          kayfabe("ny8pOhMg2ww", "Wizard Magazine 37, September 1994")],
      38: [cbr(38, "October 1994"),
          kayfabe("IMewq5ibFbs", "Wizard 38 October 1994")],
      39: [kayfabe("fFGzQnZoQDY", "Wizard 39 November 1994, Today's the 2nd Anniversary of Cartoonist Kayfabe!")],
      40: [cbr(40, "December 1994"),
          kayfabe("om2n6W9MsHE", "Wizard Magazine, Issue 40, December 1994")],
      41: [{ src: "Palmer's Picks", title: "Wizard #41: The Best of 1994", url: "https://www.palmerspicks.com/wizard-41-best-of-1994/" },
          kayfabe("tRd0OVTG89Q", "Wizard 41 January 1995")],
      42: [cbr(42, "February 1995"),
          kayfabe("-QuJPxfscmY", "Wizard Magazine 42, February 1995")],
      43: [cbr(43, "March 1995"),
          kayfabe("H_0BTx9YpjU", "Wizard 43 March 1995")],
      44: [kayfabe("75aJiYmHOv0", "Wizard 44 · April 1995: Ed Talks about his time at the Joe Kubert School, Gen13, Scud, Birthquake")],
      45: [kayfabe("Dl1UWYc_VMU", "Wizard Magazine 45, The April Fools Issue, 1995")],
      46: [cbr(46, "June 1995"),
          kayfabe("Ij9SiqGVi5E", "Wizard Magazine issue 46. May 1995! The Comic Boom Officially Goes BUST!")],
      47: [cbr(47, "July 1995"),
          kayfabe("5cY0klhoQwk", "The Sandman movie cast! John Byrne's Wonder Woman! Dredd! Ryan Ottley's Maxx! Wizard 47, June 1995")],
      48: [cbr(48, "August 1995"),
          kayfabe("32e3Na1yvpY", "Wizard Magazine 48, August 1995")],
      49: [kayfabe("E_wi-WRlApk", "Wizard 49 · Sep 1995: X-Men, Joe Madureira, Deodato, Vertigo writers, and artist portfolios")],
      50: [cbr(50, "October 1995"),
          kayfabe("TzwpuH7lwfQ", "Wizard Magazine issue 50, October 1995. Victory Lap or Flop? Cartoonist Kayfabe 4th Anniversary!")],
      51: [cbr(51, "November 1995"),
          kayfabe("yru74c-cnyc", "Comic Books Are Dying in November 1995 -- Wizard 51")],
      52: [kayfabe("vIfKMTBRUe4", "Wizard 52, December 1995, X-Files, Pitt, Alan Moore, Batman")]
    }
  };
})();
