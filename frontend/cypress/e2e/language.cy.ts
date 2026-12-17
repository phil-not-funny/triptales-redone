describe("Language switcher", () => {
  it("switches the UI to German and keeps it after a reload", () => {
    cy.visitHydrated("/search");
    cy.contains("button", "Language:").click();
    cy.contains("button", "Deutsch").click();

    cy.getCookie("locale").should("have.property", "value", "de");
    cy.contains("button", "Sprache:").should("be.visible");
    cy.get("input[type=search]").should(
      "have.attr",
      "placeholder",
      "Nach Benutzern oder Beiträgen suchen …",
    );

    cy.get("html").should("have.attr", "lang", "de");

    cy.reload();
    cy.contains("button", "Sprache:").should("be.visible");
  });

  it("shows dates in the selected language", () => {
    // The seeded trip starts ten days ago.
    const start = new Date();
    start.setDate(start.getDate() - 10);
    const short = start.toLocaleDateString("de", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    const long = start.toLocaleDateString("de", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    cy.login();
    cy.setCookie("locale", "de");
    cy.findPostGuid("Salzburg").then((guid) => {
      cy.visitHydrated(`/post/${guid}`);
      cy.contains(short).should("be.visible");
      cy.contains("Arrival").parent().should("contain", long);

      cy.visitHydrated(`/post/${guid}/edit`);
      cy.contains("button", `${long} –`).click();
      cy.get(".rdp-weekday, [role=grid] th").first().should("have.text", "Mo");
    });
  });
});
