import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";

Given("I visit the GraphWiz application", () => {
    cy.visit("/");
});

When("I upload the dataset {string}", (filePath) => {
    cy.readFile(filePath, null).then((fileContent) => {
        cy.get('input[type="file"]').first().selectFile({
            contents: fileContent,
            fileName: filePath.split('/').pop(),
            mimeType: 'text/csv'
        }, { force: true });
    });
});

When("I select {string} card number {string}", (chartType, cardNumber) => {
    // Ensure we are at a good scroll position
    cy.contains('h3', chartType, { matchCase: false })
        .should('exist')
        .scrollIntoView({ duration: 500, offset: { top: -150, left: 0 } })
        .click();

    // Wait slightly for animation/expansion
    cy.wait(500);

    // Click on the specific card
    const index = parseInt(cardNumber) - 1;
    cy.contains('h3', chartType, { matchCase: false })
        .parents('.bg-white.rounded-xl')
        .find('.grid > div')
        .eq(index)
        .should('be.visible')
        .scrollIntoView({ duration: 500, offset: { top: -200, left: 0 } })
        .click();
});

When("I upload the image {string} for detection", (filePath) => {
    // Scroll to top to ensure Image Analyzer is visible
    cy.scrollTo('topLeft', { duration: 1000 });
    cy.wait(500);

    // Try to find a header for Image Analyzer or just the second input
    // Based on App.jsx, ImageAnalyzer is in the sidebar.
    // It has a FileText like icon or similar.
    // Let's just scroll to the second input container if possible, or just top is fine as sidebar is sticky or at top left.

    cy.readFile(filePath, null).then((fileContent) => {
        // Last input is the image uploader
        cy.get('input[type="file"]').last()
            .scrollIntoView({ duration: 500 })
            .selectFile({
                contents: fileContent,
                fileName: filePath.split('/').pop(),
                mimeType: 'image/png'
            }, { force: true });
    });
});

When("I wait for {string} ms", (ms) => {
    cy.wait(parseInt(ms));
});

Then("the demo should be complete", () => {
    cy.log("Demo Completed");
});
