describe("Link preview", () => {
  it("gives crawlers the title and plain text of a post", () => {
    cy.findPostGuid("Salzburg").then((guid) => {
      cy.request({
        url: `/post/${guid}`,
        headers: { "User-Agent": "facebookexternalhit/1.1" },
      }).then(({ body }) => {
        const head = new DOMParser().parseFromString(body, "text/html").head;
        const meta = (property: string) =>
          head.querySelector(`meta[property="${property}"]`)?.getAttribute("content");

        expect(meta("og:title")).to.equal("Test trip to Salzburg");
        expect(meta("og:description")).to.equal(
          "A test post of the admin account. Feel free to edit or delete it.",
        );
      });
    });
  });
});
