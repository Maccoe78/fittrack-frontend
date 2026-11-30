describe('Fitness flow', () => {
    it('registers, creates a diet plan, logs food and deletes the account', () => {
        const name = `e2e${Date.now()}${Cypress._.random(1000, 9999)}`;
        const password = 'secret123';
        const newName = `newName`;
        const newPassword = 'NewPassword123';

        cy.visit('/register');
        cy.get('input[type="text"]').type(name);
        cy.get('input[type="password"]').type(password);
        cy.contains('button', 'Register').click();
        cy.location('pathname').should('eq', '/login');

        cy.get('input[type="text"]').type(name);
        cy.get('input[type="password"]').type(password);
        cy.contains('button', 'Login').click();
        cy.location('pathname', { timeout: 15000 }).should('eq', '/dashboard');
        cy.window().its('sessionStorage.token').should('be.a', 'string');

        cy.visit('/create-diet');
        cy.get('input[name="age"]').type('25');
        cy.get('input[name="weight"]').type('80');
        cy.get('input[name="height"]').type('180');
        cy.get('input[name="goalWeight"]').type('75');
        cy.get('select[name="gender"]').select('MALE');
        cy.get('select[name="activityLevel"]').select('SEDENTARY');
        cy.get('select[name="pace"]').select('SLOW');
        cy.contains('button', 'Create Diet Plan').click();
        cy.location('pathname').should('eq', '/dashboard');

        cy.visit('/diet-log');
        cy.contains('No food logged for this day.').should('be.visible');
        cy.get('input[placeholder="Food name"]').type('Apple');
        cy.get('input[placeholder="Calories"]').type('60');
        cy.contains('button', 'Add food').click();

        cy.contains('li', 'Apple').should('contain', '60 kcal');
        cy.contains('h2', 'Daily total')
            .closest('section')
            .should('contain', '60 kcal');

        cy.visit('/profile')
        cy.contains('button', 'Edit profile').click();
        cy.get('[data-cy="name"]').clear().type(newName);
        cy.get('[data-cy="currentPassword"]').type(password);
        cy.get('[data-cy="newPassword"]').type(newPassword);
        cy.contains('button', 'Save').click();

        cy.contains('Your profile has been updated.', { timeout: 15000 })
           .should('be.visible');

        cy.reload();
        cy.contains(newName).should('be.visible');

        cy.get('[data-cy="deletePassword"]').type(newPassword);
        cy.contains('button', 'Delete my account').click();

        cy.on('window:confirm', () => true);
        cy.contains('button', 'Delete my account').click();

        cy.location('pathname', { timeout: 15000 }).should('eq', '/login');
        cy.window().then((win) => {
            expect(win.sessionStorage.getItem('token')).to.be.null;
        });
    });
});