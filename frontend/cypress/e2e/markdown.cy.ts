import { API_URL } from "../../lib/config";

const description = `**bold** and [good](https://example.com) and [bad](javascript:alert(1))

## Heading

| a | b |
| - | - |
| 1 | 2 |

<iframe srcdoc="<script>parent.document.title='hacked'</script>"></iframe>
<img src="x" onerror="document.title='hacked'">`;

const expectSafe = (selector: string) => {
  cy.get(selector).within(() => {
    cy.contains("strong", "bold").should("be.visible");
    cy.contains("h2", "Heading").should("be.visible");
    cy.contains("td", "2").should("be.visible");
    cy.contains("a", "good").should("have.attr", "href", "https://example.com");
    cy.contains("a", "bad").should("not.have.attr", "href");
    cy.get("iframe, img").should("not.exist");
  });
  cy.title().should("not.eq", "hacked");
};

describe("Markdown in posts", () => {
  it("renders markdown but no HTML or script links, on the post and in the editor", () => {
    cy.login();
    cy.getCookie("token").then((token) => {
      cy.request({
        method: "POST",
        url: `${API_URL}/Post`,
        auth: { bearer: token!.value },
        body: {
          title: "Markdown",
          description,
          startDate: "2026-01-01",
          endDate: "2026-01-02",
          days: [],
        },
      }).then(({ body: guid }) => {
        cy.visitHydrated(`/post/${guid}`);
        expectSafe(".wmde-markdown");

        cy.visitHydrated(`/post/${guid}/edit`);
        expectSafe(".w-md-editor-preview .wmde-markdown");
      });
    });
  });
});
