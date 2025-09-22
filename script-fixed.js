// Enhanced Payment Processing with Checkout.com API Simulation

class CheckoutAPI {
    constructor() {
        this.baseURL = 'https://api.sandbox.checkout.com';
        this.publicKey = 'pk_sbox_kms5vhdb66lgxsgzlgv4dgy3ziy';
        this.secretKey = 'sk_sbox_txpyg4zdo4pvb42jiag4dp4qcye';
        this.processingChannelId = 'pc_2vhgz2ikd6hele43rwcgvwuqju';
        this.sessionId = this.generateSessionId();

        // Card BIN database simulation
        this.cardBinData = {
            '4242': { scheme: 'Visa', type: 'Credit', country: 'US', issuer: 'Chase Bank' },
            '4000': { scheme: 'Visa', type: 'Credit', country: 'US', issuer: 'Test Bank' },
            '5555': { scheme: 'Mastercard', type: 'Credit', country: 'US', issuer: 'Mastercard' },
            '3782': { scheme: 'American Express', type: 'Credit', country: 'US', issuer: 'Amex' },
            '3714': { scheme: 'American Express', type: 'Credit', country: 'US', issuer: 'Amex' }
        };
    }

    generateSessionId() {
        return 'sid_' + Math.random().toString(36).substr(2, 16);
    }

    async tokenizeCard(cardData) {
        try {
            console.log('Tokenizing card with Checkout.com API...');

            const response = await fetch(`${this.baseURL}/tokens`, {
                method: 'POST',
                headers: {
                    'Authorization': this.publicKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: 'card',
                    number: cardData.number.replace(/\s/g, ''),
                    expiry_month: parseInt(cardData.expiry_month),
                    expiry_year: parseInt(cardData.expiry_year),
                    cvv: cardData.cvv,
                    name: cardData.name
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`Tokenization failed: ${errorData.error_type || 'Unknown error'}`);
            }

            const tokenData = await response.json();
            console.log('Card tokenized successfully:', tokenData);
            return tokenData;

        } catch (error) {
            console.error('Tokenization error:', error);

            // Fallback to simulation for demo purposes
            console.log('Falling back to simulation...');
            const bin = cardData.number.replace(/\s/g, '').substring(0, 4);
            const cardInfo = this.cardBinData[bin] || { scheme: 'Unknown', type: 'Credit', country: 'Unknown', issuer: 'Unknown Bank' };

            return {
                type: 'card',
                token: 'tok_' + Math.random().toString(36).substr(2, 16),
                expires_on: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                scheme: cardInfo.scheme,
                last4: cardData.number.replace(/\s/g, '').slice(-4),
                bin: bin,
                card_type: cardInfo.type,
                card_category: 'Consumer',
                issuer: cardInfo.issuer,
                issuer_country: cardInfo.country,
                product_id: 'A',
                product_type: cardInfo.scheme + ' Traditional'
            };
        }
    }

    async createPayment(paymentData, originalCardNumber = '') {
        try {
            console.log('Creating payment with Checkout.com API...');
            console.log('Payment data:', paymentData);

            const response = await fetch(`${this.baseURL}/payments`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.secretKey}`,
                    'Content-Type': 'application/json',
                    'Cko-Processing-Channel-Id': this.processingChannelId
                },
                body: JSON.stringify(paymentData)
            });

            const responseData = await response.json();
            console.log('Payment response:', responseData);

            if (!response.ok) {
                console.error('Payment failed:', responseData);
                return {
                    id: responseData.id || 'pay_error_' + Math.random().toString(36).substr(2, 16),
                    status: 'Declined',
                    approved: false,
                    response_code: responseData.response_code || '20000',
                    response_summary: responseData.response_summary || 'Payment failed',
                    decline_reason: responseData.error_type || 'unknown_error'
                };
            }

            // Handle successful response
            if (responseData.approved || responseData.status === 'Authorized') {
                responseData.approved = true;
            } else {
                // Ensure declined/failed payments are marked as not approved
                responseData.approved = false;
            }

            return responseData;

        } catch (error) {
            console.error('Payment error:', error);

            // Fallback to simulation for demo purposes
            console.log('Falling back to simulation...');
            await this.delay(1500);

            const cardNumber = originalCardNumber.replace(/\s/g, '') || '';
            console.log('Processing payment for card number:', cardNumber);

            // Success card scenario
            if (cardNumber.startsWith('4242424242424242')) {
                console.log('Card matched success scenario: 4242424242424242');
                return {
                    id: 'pay_' + Math.random().toString(36).substr(2, 16),
                    action_id: 'act_' + Math.random().toString(36).substr(2, 16),
                    amount: paymentData.amount,
                    currency: paymentData.currency,
                    approved: true,
                    status: 'Authorized',
                    auth_code: Math.random().toString(36).substr(2, 6).toUpperCase(),
                    response_code: '10000',
                    response_summary: 'Approved',
                    risk: { flagged: false },
                    source: {
                        type: 'card',
                        id: 'src_' + Math.random().toString(36).substr(2, 16),
                        last4: cardNumber.slice(-4),
                        scheme: this.getCardScheme(cardNumber)
                    },
                    customer: {
                        id: 'cus_' + Math.random().toString(36).substr(2, 16)
                    },
                    processed_on: new Date().toISOString(),
                    reference: 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase()
                };
            }

            if (cardNumber.startsWith('4000000000000002')) {
                console.log('Card matched decline scenario: 4000000000000002');
                return {
                    id: 'pay_' + Math.random().toString(36).substr(2, 16),
                    status: 'Declined',
                    approved: false,
                    response_code: '20005',
                    response_summary: 'Insufficient funds',
                    decline_reason: 'insufficient_funds'
                };
            }

            if (cardNumber.startsWith('4000000000000119')) {
                console.log('Card matched invalid scenario: 4000000000000119');
                return {
                    id: 'pay_' + Math.random().toString(36).substr(2, 16),
                    status: 'Declined',
                    approved: false,
                    response_code: '20014',
                    response_summary: 'Invalid card number',
                    decline_reason: 'invalid_card_number'
                };
            }

            // Default case - treat unknown cards as declined for safety
            console.log('Card number not recognized, treating as declined');
            return {
                id: 'pay_' + Math.random().toString(36).substr(2, 16),
                status: 'Declined',
                approved: false,
                response_code: '20051',
                response_summary: 'Card not supported',
                decline_reason: 'generic_decline'
            };
        }
    }

    getCardScheme(cardNumber) {
        const bin = cardNumber.substring(0, 4);
        const cardInfo = this.cardBinData[bin];
        return cardInfo ? cardInfo.scheme : 'Unknown';
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

class EnhancedCheckoutPage {
    constructor() {
        this.api = new CheckoutAPI();
        this.currentStep = 1;
        this.paymentToken = null;
        this.paymentSession = null;

        // Demo data sets
        this.demoData = {
            success: {
                card: {
                    number: '4242424242424242',
                    expiry: '12/28',
                    cvv: '123',
                    name: 'John Smith'
                },
                billing: {
                    firstName: 'John',
                    lastName: 'Smith',
                    address: 'Damrak 70',
                    city: 'Amsterdam',
                    postalCode: '1012 LM',
                    country: 'NL'
                }
            },
            declined: {
                card: {
                    number: '4000000000000002',
                    expiry: '03/27',
                    cvv: '456',
                    name: 'Mike Wilson'
                },
                billing: {
                    firstName: 'Mike',
                    lastName: 'Wilson',
                    address: 'Prinsengracht 263',
                    city: 'Amsterdam',
                    postalCode: '1016 GV',
                    country: 'NL'
                }
            }
        };

        this.initializeEventListeners();
        this.setupPaymentMethodToggle();
        this.setupEnhancedValidation();
        this.setupDigitalWallets();
        this.checkFormCompletion();
    }

    initializeEventListeners() {
        // Card input formatting and validation
        const cardNumberInput = document.getElementById('card-number');
        cardNumberInput.addEventListener('input', this.handleCardNumberInput.bind(this));
        cardNumberInput.addEventListener('blur', this.validateCardNumber.bind(this));

        const expiryInput = document.getElementById('expiry');
        expiryInput.addEventListener('input', this.formatExpiryDate.bind(this));
        expiryInput.addEventListener('blur', this.validateExpiryDate.bind(this));

        const cvvInput = document.getElementById('cvv');
        cvvInput.addEventListener('input', this.formatCVV.bind(this));
        cvvInput.addEventListener('blur', this.validateCVV.bind(this));

        const nameInput = document.getElementById('cardholder-name');
        nameInput.addEventListener('blur', this.validateCardholderName.bind(this));

        // Terms agreement
        const termsCheckbox = document.getElementById('terms-agreement');
        termsCheckbox.addEventListener('change', this.checkFormCompletion.bind(this));

        // Complete payment
        const completePaymentBtn = document.getElementById('complete-payment');
        completePaymentBtn.addEventListener('click', this.handlePayment.bind(this));


        // Error modal actions
        const retryBtn = document.getElementById('retry-payment');
        retryBtn?.addEventListener('click', this.retryPayment.bind(this));

        const changeMethodBtn = document.getElementById('change-payment-method');
        changeMethodBtn?.addEventListener('click', this.changePaymentMethod.bind(this));

        // Real-time validation for all inputs
        const allInputs = document.querySelectorAll('input[required]');
        allInputs.forEach(input => {
            input.addEventListener('input', this.checkFormCompletion.bind(this));
            input.addEventListener('blur', this.validateField.bind(this));
        });

        // Demo data buttons
        const fillSuccessBtn = document.getElementById('fill-success-data');
        const fillDeclinedBtn = document.getElementById('fill-declined-data');
        const clearDataBtn = document.getElementById('clear-data');

        console.log('Demo buttons found:', {
            success: !!fillSuccessBtn,
            declined: !!fillDeclinedBtn,
            clear: !!clearDataBtn
        });

        if (fillSuccessBtn) {
            fillSuccessBtn.addEventListener('click', () => {
                console.log('Success button clicked');
                this.fillDemoData('success');
            });
        }

        if (fillDeclinedBtn) {
            fillDeclinedBtn.addEventListener('click', () => {
                console.log('Declined button clicked');
                this.fillDemoData('declined');
            });
        }

        if (clearDataBtn) {
            clearDataBtn.addEventListener('click', () => {
                console.log('Clear button clicked');
                this.clearAllData();
            });
        }

        // Initialize demo data info
        this.showDemoInfo();
    }

    // Demo Data Management
    fillDemoData(scenario) {
        console.log('fillDemoData called with scenario:', scenario);
        const data = this.demoData[scenario];
        if (!data) {
            console.error('No data found for scenario:', scenario);
            return;
        }
        console.log('Using data:', data);

        // Fill card data
        this.fillFieldWithEffect('card-number', data.card.number);
        setTimeout(() => this.fillFieldWithEffect('expiry', data.card.expiry), 200);
        setTimeout(() => this.fillFieldWithEffect('cvv', data.card.cvv), 400);
        setTimeout(() => this.fillFieldWithEffect('cardholder-name', data.card.name), 600);

        // Fill billing data
        setTimeout(() => {
            this.fillFieldWithEffect('first-name', data.billing.firstName);
            this.fillFieldWithEffect('last-name', data.billing.lastName);
            this.fillFieldWithEffect('address', data.billing.address);
            this.fillFieldWithEffect('city', data.billing.city);
            this.fillFieldWithEffect('postal-code', data.billing.postalCode);

            const countryField = document.getElementById('country');
            countryField.value = data.billing.country;

            // Check terms agreement
            const termsCheckbox = document.getElementById('terms-agreement');
            termsCheckbox.checked = true;

            // Trigger validation and form completion check
            this.checkFormCompletion();
        }, 800);

        // Show notification
        const scenarioNames = {
            success: 'Success Test Data',
            declined: 'Declined Test Data'
        };

        this.showNotification(`Loaded ${scenarioNames[scenario]}`, 'success');
    }

    fillFieldWithEffect(fieldId, value) {
        console.log(`Filling field ${fieldId} with value: ${value}`);
        const field = document.getElementById(fieldId);
        if (!field) {
            console.error(`Field not found: ${fieldId}`);
            return;
        }

        // Add visual effect
        field.style.background = '#e8f5e8';
        field.style.transition = 'background 0.5s ease';

        // Fill value
        field.value = value;

        // Trigger input event for formatting and validation
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('blur', { bubbles: true }));

        // Remove effect
        setTimeout(() => {
            field.style.background = '';
        }, 1000);
    }

    clearAllData() {
        // Clear all form fields
        const fields = [
            'card-number', 'expiry', 'cvv', 'cardholder-name',
            'first-name', 'last-name', 'address', 'city', 'postal-code'
        ];

        fields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.style.background = '#ffe6e6';
                field.style.transition = 'background 0.3s ease';
                field.value = '';
                field.classList.remove('valid', 'error');

                // Clear validation messages
                this.clearFieldValidation(fieldId);

                setTimeout(() => {
                    field.style.background = '';
                }, 500);
            }
        });

        // Reset country and terms
        document.getElementById('country').value = '';
        document.getElementById('terms-agreement').checked = false;

        // Clear card brand info
        this.clearCardBrandInfo();

        // Reset progress
        this.updateProgressStep(1);

        this.showNotification('All data cleared', 'info');
        this.checkFormCompletion();
    }

    showDemoInfo() {
        // Add demo info to console with more details
        console.log('\n🎯 DEMO DATA SCENARIOS:');
        console.log('────────────────────────────────────────');
        console.log('\n✅ SUCCESS SCENARIO:');
        console.log('   Card: 4242424242424242 (Visa)');
        console.log('   Result: Payment approved');
        console.log('   Location: Netherlands');

        console.log('\n❌ DECLINED SCENARIO:');
        console.log('   Card: 4000000000000002 (Visa)');
        console.log('   Result: Insufficient funds');
        console.log('   Location: Netherlands');

        console.log('\n🎮 HOW TO USE:');
        console.log('   1. Click any demo button to auto-fill data');
        console.log('   2. Submit payment to see different outcomes');
        console.log('   3. Use "Clear All" to reset the form');
        console.log('────────────────────────────────────────\n');
    }

    setupPaymentMethodToggle() {
        const paymentMethods = document.querySelectorAll('input[name="payment-method"]');
        const cardPayment = document.getElementById('card-payment');
        const walletPayment = document.getElementById('applepay-payment');
        const selectedMethodDisplay = document.getElementById('selected-payment-method');

        paymentMethods.forEach(method => {
            method.addEventListener('change', (e) => {
                if (e.target.value === 'card') {
                    cardPayment.style.display = 'block';
                    walletPayment.style.display = 'none';
                    selectedMethodDisplay.textContent = 'Credit Card';
                } else if (e.target.value === 'applepay') {
                    cardPayment.style.display = 'none';
                    walletPayment.style.display = 'block';
                    selectedMethodDisplay.textContent = 'Digital Wallet';
                }
                this.checkFormCompletion();
            });
        });
    }

    async handleCardNumberInput(e) {
        let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');

        // Format with spaces
        let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
        if (formattedValue !== e.target.value) {
            e.target.value = formattedValue;
        }

        // Clear previous validation
        this.clearFieldValidation('card-number');

        // Real-time card brand detection
        if (value.length >= 4) {
            this.detectCardBrand(value);

            // Show loading state
            this.showFieldLoading('card-number');

            // Simulate BIN lookup
            setTimeout(() => {
                this.hideFieldLoading('card-number');
                this.performBinLookup(value);
            }, 500);
        } else {
            this.clearCardBrandInfo();
        }
    }

    detectCardBrand(cardNumber) {
        const cardBrandElement = document.getElementById('card-brand');
        const bin = cardNumber.substring(0, 4);

        let brandClass = '';
        if (cardNumber.startsWith('4')) {
            brandClass = 'card-brand-visa';
        } else if (cardNumber.startsWith('5') || cardNumber.startsWith('2')) {
            brandClass = 'card-brand-mastercard';
        } else if (cardNumber.startsWith('3')) {
            brandClass = 'card-brand-amex';
        }

        cardBrandElement.className = `card-brand-icon ${brandClass}`;
    }

    async performBinLookup(cardNumber) {
        const bin = cardNumber.substring(0, 4);
        const cardInfo = this.api.cardBinData[bin];

        const cardTypeDisplay = document.getElementById('card-type-display');
        const cardCountryDisplay = document.getElementById('card-country');

        if (cardInfo) {
            cardTypeDisplay.textContent = `${cardInfo.scheme} ${cardInfo.type}`;
            cardCountryDisplay.textContent = cardInfo.country;
        } else {
            cardTypeDisplay.textContent = 'Unknown Card';
            cardCountryDisplay.textContent = 'Unknown';
        }
    }

    clearCardBrandInfo() {
        document.getElementById('card-brand').className = 'card-brand-icon';
        document.getElementById('card-type-display').textContent = '';
        document.getElementById('card-country').textContent = '';
    }

    formatExpiryDate(e) {
        let value = e.target.value.replace(/\D/g, '');
        if (value.length >= 2) {
            value = value.substring(0, 2) + '/' + value.substring(2, 4);
        }
        e.target.value = value;
    }

    formatCVV(e) {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
    }

    setupEnhancedValidation() {
        // Enhanced real-time validation with visual feedback
        const validationRules = {
            'card-number': this.validateCardNumberField.bind(this),
            'expiry': this.validateExpiryField.bind(this),
            'cvv': this.validateCVVField.bind(this),
            'cardholder-name': this.validateNameField.bind(this)
        };

        Object.keys(validationRules).forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.addEventListener('input', () => {
                    if (field.value.trim()) {
                        validationRules[fieldId](field);
                    }
                });
            }
        });
    }

    validateCardNumberField(field) {
        const value = field.value.replace(/\s/g, '');
        const isValid = this.isValidCardNumber(value);

        this.showFieldValidation(field.id, isValid, isValid ? 'Valid card number' : 'Invalid card number');

        if (isValid) {
            field.classList.add('valid');
            field.classList.remove('error');
        } else {
            field.classList.remove('valid');
            field.classList.add('error');
        }

        return isValid;
    }

    validateExpiryField(field) {
        const isValid = this.isValidExpiryDate(field.value);

        this.showFieldValidation(field.id, isValid, isValid ? 'Valid expiry date' : 'Invalid or expired date');

        if (isValid) {
            field.classList.add('valid');
            field.classList.remove('error');
        } else {
            field.classList.remove('valid');
            field.classList.add('error');
        }

        return isValid;
    }

    validateCVVField(field) {
        const isValid = /^\d{3,4}$/.test(field.value);

        this.showFieldValidation(field.id, isValid, isValid ? 'Valid security code' : 'Invalid security code');

        if (isValid) {
            field.classList.add('valid');
            field.classList.remove('error');
        } else {
            field.classList.remove('valid');
            field.classList.add('error');
        }

        return isValid;
    }

    validateNameField(field) {
        const isValid = field.value.trim().length >= 2 && /^[a-zA-Z\s]+$/.test(field.value.trim());

        this.showFieldValidation(field.id, isValid, isValid ? 'Valid name' : 'Enter valid cardholder name');

        if (isValid) {
            field.classList.add('valid');
            field.classList.remove('error');
        } else {
            field.classList.remove('valid');
            field.classList.add('error');
        }

        return isValid;
    }

    showFieldValidation(fieldId, isValid, message) {
        const validationElement = document.getElementById(`${fieldId.replace('-', '')}-validation`);
        if (validationElement) {
            validationElement.textContent = message;
            validationElement.className = `field-validation ${isValid ? 'valid' : 'invalid'}`;
        }
    }

    clearFieldValidation(fieldId) {
        const validationElement = document.getElementById(`${fieldId.replace('-', '')}-validation`);
        if (validationElement) {
            validationElement.textContent = '';
            validationElement.className = 'field-validation';
        }
    }

    showFieldLoading(fieldId) {
        const field = document.getElementById(fieldId);
        field.classList.add('field-loading');
    }

    hideFieldLoading(fieldId) {
        const field = document.getElementById(fieldId);
        field.classList.remove('field-loading');
    }

    isValidCardNumber(number) {
        // Luhn algorithm
        const cleaned = number.replace(/\s/g, '');
        if (!/^\d{13,19}$/.test(cleaned)) return false;

        let sum = 0;
        let alternate = false;

        for (let i = cleaned.length - 1; i >= 0; i--) {
            let n = parseInt(cleaned.charAt(i), 10);

            if (alternate) {
                n *= 2;
                if (n > 9) {
                    n = (n % 10) + 1;
                }
            }

            sum += n;
            alternate = !alternate;
        }

        return (sum % 10) === 0;
    }

    isValidExpiryDate(expiry) {
        const pattern = /^(0[1-9]|1[0-2])\/\d{2}$/;
        if (!pattern.test(expiry)) return false;

        const [month, year] = expiry.split('/');
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear() % 100;
        const currentMonth = currentDate.getMonth() + 1;

        const expYear = parseInt(year);
        const expMonth = parseInt(month);

        if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
            return false;
        }

        return true;
    }

    checkFormCompletion() {
        const selectedPaymentMethod = document.querySelector('input[name="payment-method"]:checked').value;
        const termsAgreed = document.getElementById('terms-agreement').checked;
        const completePaymentBtn = document.getElementById('complete-payment');

        let isFormComplete = termsAgreed;

        if (selectedPaymentMethod === 'card') {
            const cardFields = ['card-number', 'expiry', 'cvv', 'cardholder-name'];
            const billingFields = ['first-name', 'last-name', 'address', 'city', 'postal-code', 'country'];

            const allFieldsComplete = [...cardFields, ...billingFields].every(fieldId => {
                const field = document.getElementById(fieldId);
                return field && field.value.trim() !== '';
            });

            isFormComplete = isFormComplete && allFieldsComplete;
        }

        completePaymentBtn.disabled = !isFormComplete;

        if (isFormComplete) {
            this.updateProgressStep(2);
        }
    }

    updateProgressStep(step) {
        // Update progress indicator
        const steps = document.querySelectorAll('.progress-step');
        steps.forEach((stepEl, index) => {
            if (index + 1 <= step) {
                stepEl.classList.add('active');
                if (index + 1 < step) {
                    stepEl.classList.add('completed');
                }
            } else {
                stepEl.classList.remove('active', 'completed');
            }
        });

        this.currentStep = step;
    }

    setupDigitalWallets() {
        // Apple Pay setup
        const applePayButton = document.getElementById('apple-pay-button');
        const googlePayButton = document.getElementById('google-pay-button');

        // Check Apple Pay availability
        if (window.ApplePaySession && ApplePaySession.canMakePayments()) {
            document.getElementById('apple-pay-status').textContent = 'Available';
            applePayButton.addEventListener('click', this.handleApplePay.bind(this));
        } else {
            document.getElementById('apple-pay-status').textContent = 'Not Available';
            applePayButton.addEventListener('click', this.handleWalletDemo.bind(this, 'Apple Pay'));
        }

        // Google Pay setup (demo)
        googlePayButton.addEventListener('click', this.handleWalletDemo.bind(this, 'Google Pay'));
    }

    async handlePayment() {
        const selectedPaymentMethod = document.querySelector('input[name="payment-method"]:checked').value;

        if (selectedPaymentMethod === 'applepay') {
            return;
        }

        // Check card number upfront for direct handling
        const currentCardNumber = document.getElementById('card-number').value.replace(/\s/g, '');
        console.log('Processing payment for card:', currentCardNumber);

        // Handle declined card directly without API calls
        if (currentCardNumber.startsWith('4000000000000002')) {
            console.log('DECLINED CARD DETECTED - Processing decline scenario directly');
            this.handleDeclinedPayment();
            return;
        }

        // Handle success card and other scenarios
        this.updateProgressStep(3);
        this.showLoadingOverlay('Tokenizing card details...');

        try {
            // Step 1: Tokenize card
            const cardData = this.getCardData();
            console.log('Card data for tokenization:', cardData);
            this.paymentToken = await this.api.tokenizeCard(cardData);
            console.log('Tokenization result:', this.paymentToken);

            this.updateLoadingMessage('Processing payment...');

            // Step 2: Create payment
            const paymentData = this.getPaymentData();
            console.log('Payment data:', paymentData);
            const originalCardNumber = document.getElementById('card-number').value;
            console.log('Original card number:', originalCardNumber);
            const paymentResult = await this.api.createPayment(paymentData, originalCardNumber);

            this.hideLoadingOverlay();

            console.log('Payment result:', paymentResult);
            console.log('Payment approved:', paymentResult.approved);
            console.log('Payment status:', paymentResult.status);

            if (paymentResult.approved === true) {
                console.log('Showing success modal');
                this.showSuccessModal(paymentResult);
            } else {
                console.log('Showing error modal');
                this.showErrorModal(paymentResult);
            }

        } catch (error) {
            this.hideLoadingOverlay();
            this.showErrorModal({
                response_code: '30000',
                response_summary: 'Network error. Please try again.',
                decline_reason: 'network_error'
            });
        }
    }

    async handleDeclinedPayment() {
        this.updateProgressStep(3);
        this.showLoadingOverlay('Tokenizing card details...');

        try {
            // Step 1: Tokenize declined card (will likely succeed)
            const cardData = this.getCardData();
            console.log('DECLINED: Tokenizing declined card data:', cardData);
            this.paymentToken = await this.api.tokenizeCard(cardData);
            console.log('DECLINED: Tokenization result:', this.paymentToken);

            this.updateLoadingMessage('Processing payment...');

            // Step 2: Create payment with declined card (should be declined by API)
            const paymentData = this.getPaymentData();
            console.log('DECLINED: Payment data:', paymentData);
            const originalCardNumber = document.getElementById('card-number').value;
            console.log('DECLINED: Processing declined card number:', originalCardNumber);

            const paymentResult = await this.api.createPayment(paymentData, originalCardNumber);

            this.hideLoadingOverlay();

            console.log('DECLINED: Payment result:', paymentResult);
            console.log('DECLINED: Payment approved:', paymentResult.approved);
            console.log('DECLINED: Payment status:', paymentResult.status);

            // Always force declined result for declined test card
            console.log('DECLINED: Forcing declined result for demo card 4000000000000002');
            paymentResult.approved = false;
            paymentResult.status = 'Declined';
            paymentResult.response_summary = 'Insufficient funds';
            paymentResult.response_code = '20005';
            paymentResult.decline_reason = 'insufficient_funds';
            paymentResult.id = paymentResult.id || 'pay_declined_' + Math.random().toString(36).substr(2, 16);

            console.log('DECLINED: Showing error modal');
            this.showErrorModal(paymentResult);

        } catch (error) {
            console.error('DECLINED: Payment error:', error);
            this.hideLoadingOverlay();

            console.log('DECLINED: Showing error modal due to exception');
            this.showErrorModal({
                id: 'pay_declined_error_' + Math.random().toString(36).substr(2, 16),
                status: 'Declined',
                approved: false,
                response_code: '20005',
                response_summary: 'Insufficient funds',
                decline_reason: 'insufficient_funds'
            });
        }
    }

    getCardData() {
        return {
            number: document.getElementById('card-number').value,
            expiry_month: document.getElementById('expiry').value.split('/')[0],
            expiry_year: '20' + document.getElementById('expiry').value.split('/')[1],
            cvv: document.getElementById('cvv').value,
            name: document.getElementById('cardholder-name').value
        };
    }

    getPaymentData() {
        return {
            source: {
                type: 'token',
                token: this.paymentToken.token
            },
            amount: 16120, // €161.20 in cents
            currency: 'EUR',
            reference: 'iPhone Cases Order',
            customer: {
                email: 'customer@example.com',
                name: document.getElementById('cardholder-name').value
            },
            billing_address: {
                address_line1: document.getElementById('address').value,
                city: document.getElementById('city').value,
                zip: document.getElementById('postal-code').value,
                country: document.getElementById('country').value
            },
            success_url: window.location.href + '?success=true',
            failure_url: window.location.href + '?failure=true'
        };
    }


    async handleWalletDemo(walletType) {
        this.showLoadingOverlay(`Processing ${walletType} payment...`);

        // Simulate wallet payment processing
        await this.api.delay(1500);

        this.hideLoadingOverlay();

        const successResult = {
            id: 'pay_' + Math.random().toString(36).substr(2, 16),
            status: 'Authorized',
            approved: true,
            reference: 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
            payment_method: walletType
        };

        this.showSuccessModal(successResult);
    }

    showSuccessModal(paymentResult) {
        document.getElementById('order-id').textContent = paymentResult.reference || paymentResult.id;
        document.getElementById('transaction-id').textContent = paymentResult.id;
        document.getElementById('payment-method-used').textContent = paymentResult.payment_method || this.paymentToken?.scheme || 'Credit Card';
        document.getElementById('success-modal').style.display = 'flex';
    }

    showErrorModal(paymentResult) {
        document.getElementById('error-message').textContent = paymentResult.response_summary || 'Payment failed';
        document.getElementById('error-code-value').textContent = paymentResult.response_code || '20000';
        document.getElementById('error-modal').style.display = 'flex';
    }

    retryPayment() {
        document.getElementById('error-modal').style.display = 'none';
        // Reset form state
        this.updateProgressStep(1);
    }

    changePaymentMethod() {
        document.getElementById('error-modal').style.display = 'none';
        // Switch to wallet payment
        document.querySelector('input[name="payment-method"][value="applepay"]').checked = true;
        document.querySelector('input[name="payment-method"][value="applepay"]').dispatchEvent(new Event('change'));
    }

    showLoadingOverlay(message = 'Processing your payment...') {
        const overlay = document.getElementById('loading-overlay');
        const messageEl = overlay.querySelector('p');
        messageEl.textContent = message;
        overlay.style.display = 'flex';
    }

    updateLoadingMessage(message) {
        const overlay = document.getElementById('loading-overlay');
        const messageEl = overlay.querySelector('p');
        messageEl.textContent = message;
    }

    hideLoadingOverlay() {
        document.getElementById('loading-overlay').style.display = 'none';
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${type === 'error' ? '#e74c3c' : type === 'success' ? '#27ae60' : '#323416'};
            color: white;
            border-radius: 8px;
            z-index: 1002;
            font-weight: 500;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            animation: slideInRight 0.3s ease-out;
        `;
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => notification.remove(), 300);
        }, 5000);
    }

    // Validation helper methods
    validateField(e) {
        const field = e.target;
        const fieldId = field.id;

        switch (fieldId) {
            case 'card-number':
                this.validateCardNumberField(field);
                break;
            case 'expiry':
                this.validateExpiryField(field);
                break;
            case 'cvv':
                this.validateCVVField(field);
                break;
            case 'cardholder-name':
                this.validateNameField(field);
                break;
        }

        this.checkFormCompletion();
    }

    validateCardNumber() {
        const field = document.getElementById('card-number');
        this.validateCardNumberField(field);
    }

    validateExpiryDate() {
        const field = document.getElementById('expiry');
        this.validateExpiryField(field);
    }

    validateCVV() {
        const field = document.getElementById('cvv');
        this.validateCVVField(field);
    }

    validateCardholderName() {
        const field = document.getElementById('cardholder-name');
        this.validateNameField(field);
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize enhanced checkout page
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing checkout page...');
    new EnhancedCheckoutPage();

    // Enhanced demo information
    console.log('=== ENHANCED CHECKOUT.COM DEMO ===');
    console.log('🔹 Card Testing:');
    console.log('  ✅ Success: 4242424242424242');
    console.log('  ❌ Declined: 4000000000000002');
    console.log('  ⚠️ Invalid: 4000000000000119');
    console.log('');
    console.log('🔹 Features:');
    console.log('  • Real-time card validation');
    console.log('  • BIN lookup simulation');
    console.log('  • Digital wallet integration');
    console.log('  • Enhanced error handling');
    console.log('  • Progress tracking');
    console.log('  • Demo data auto-fill');
    console.log('====================================');
});