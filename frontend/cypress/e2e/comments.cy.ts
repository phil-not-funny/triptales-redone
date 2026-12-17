import { API_URL } from "../../lib/config";

describe("Comments", () => {
  beforeEach(() => {
    cy.findPostGuid("Salzburg").as("guid");
  });

  it("lets a logged in user comment on a post", function () {
    const text = `Cypress comment ${Date.now()}`;
    cy.login();
    cy.visitHydrated(`/post/${this.guid}`);

    cy.get("textarea[placeholder='Write a comment...']").type(text);
    cy.contains("button", "Post Comment").click();
    cy.contains(text).should("be.visible");

    cy.reload();
    cy.contains(text).should("be.visible");
  });

  it("keeps older replies visible after replying and remembers a like", function () {
    const id = Date.now();
    const comment = (body: object) =>
      cy.getCookie("token").then((token) =>
        cy
          .request({
            method: "POST",
            url: `${API_URL}/Comment`,
            auth: { bearer: token!.value },
            body,
          })
          .its("body.guid"),
      );
    const thread = () =>
      cy.contains("p", `Parent ${id}`).parent().parent();

    cy.login();
    comment({ post: this.guid, content: `Parent ${id}` }).then((parent) =>
      comment({ parent, content: `Older reply ${id}` }),
    );
    cy.visitHydrated(`/post/${this.guid}`);

    thread().contains("button", "Reply").click();
    thread().find("textarea").type(`New reply ${id}`);
    thread().contains("button", "Post Reply").click();
    cy.contains(`New reply ${id}`).should("be.visible");
    cy.contains(`Older reply ${id}`).should("be.visible");
    cy.get("[data-sonner-toast]").should("have.length", 1);

    thread().find("button:has(.lucide-heart)").first().click();
    thread().find(".lucide-heart").first().should("have.class", "fill-destructive");
    cy.reload();
    thread().find(".lucide-heart").first().should("have.class", "fill-destructive");
  });

  it("hides the comment form when logged out", function () {
    cy.visitHydrated(`/post/${this.guid}`);
    cy.contains("Comments").should("be.visible");
    cy.get("textarea[placeholder='Write a comment...']").should("not.exist");
  });
});
