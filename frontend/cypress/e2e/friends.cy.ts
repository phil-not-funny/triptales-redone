import { API_URL } from "../../lib/config";

/** The API only toggles, so follow only if not following yet. */
const ensureFollowing = (follower: string, target: string) => {
  cy.login(follower, follower);
  cy.getCookie("token").then((token) => {
    const auth = { bearer: token!.value };
    cy.request({ url: `${API_URL}/User/${target}`, auth }).then(({ body }) => {
      if (!body.userFollowing)
        cy.request({ method: "POST", url: `${API_URL}/User/follow/${body.guid}`, auth });
    });
  });
};

describe("Friends", () => {
  it("marks users who follow each other as friends", () => {
    ensureFollowing("admin", "intrexx");
    ensureFollowing("intrexx", "admin");

    cy.visitHydrated("/user/admin");
    cy.get("h1").parent().contains("Friend").should("be.visible");

    cy.contains("button", "Unfollow").click();
    cy.get("h1").parent().contains("Friend").should("not.exist");

    cy.contains("button", "Follow").click();
    cy.get("h1").parent().contains("Friend").should("be.visible");

    cy.visitHydrated("/search?q=admin");
    cy.contains("a", "@admin").contains("Friend").should("be.visible");
  });
});
