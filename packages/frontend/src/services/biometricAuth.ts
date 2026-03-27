// packages/frontend/src/services/biometricAuth.ts

import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';

const API_URL = 'http://localhost:3001';

export const isBiometricsSupported = (): boolean => {
  return browserSupportsWebAuthn();
};

export const registerBiometric = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/register-biometric`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'user-1' }),
    });

    const attestationOptions: PublicKeyCredentialCreationOptionsJSON = await response.json();
    const attestationResponse = await startRegistration({ optionsJSON: attestationOptions });

    await fetch(`${API_URL}/verify-biometric-registration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'user-1', attestationResponse }),
    });

    return true;
  } catch (error) {
    console.error('Biometric registration failed:', error);
    return false;
  }
};

export const authenticateBiometric = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/authenticate-biometric`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'user-1' }),
    });

    const assertionOptions: PublicKeyCredentialRequestOptionsJSON = await response.json();
    const assertionResponse = await startAuthentication({ optionsJSON: assertionOptions });

    await fetch(`${API_URL}/verify-biometric-authentication`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'user-1', assertionResponse }),
    });

    return true;
  } catch (error) {
    console.error('Biometric authentication failed:', error);
    return false;
  }
};
