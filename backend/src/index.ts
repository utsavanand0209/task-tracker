import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
  type VerifiedRegistrationResponse,
  type WebAuthnCredential,
  } from '@simplewebauthn/server';

const app = express();
const port = 3001;
const rpID = 'localhost';

// Add this interface to handle types
interface MyCredential {
  credentialID: string;
  credentialPublicKey: Uint8Array;
  counter: number;
  transports?: AuthenticatorTransport[];
}

type AuthenticatorTransport = 'ble' | 'cable' | 'hybrid' | 'internal' | 'nfc' | 'smart-card' | 'usb';

app.use(bodyParser.json());
app.use(cors({ origin: 'http://localhost:5173' }));

// Mock data storage for users and challenges
const users = new Map();
let currentChallenge: string | null = null;

app.post('/register-biometric', async (req, res) => {
    const { userId } = req.body;
    const user = { id: userId, name: `user-${userId}`, credentials: [] as MyCredential[] };
    users.set(userId, user);

    const options = await generateRegistrationOptions({
        rpName: 'Task Tracker',
        rpID,
        userID: user.id,
        userName: user.name,
        attestationType: 'none',
        authenticatorSelection: {
            residentKey: 'required',
            userVerification: 'preferred',
        },
    });

    currentChallenge = options.challenge;
    res.json(options);
});

app.post('/verify-biometric-registration', async (req, res) => {
    const { userId, attestationResponse } = req.body;
    const user = users.get(userId);

    if (!user || !currentChallenge) {
        return res.status(400).send('Invalid request');
    }

    let verification: VerifiedRegistrationResponse;
    try {
        verification = await verifyRegistrationResponse({
            response: attestationResponse,
            expectedChallenge: currentChallenge,
            expectedOrigin: 'http://localhost:5173',
            expectedRPID: rpID,
            requireUserVerification: true,
        });
    } catch (error) {
        return res.status(400).send('Verification failed');
    }

    const { registrationInfo } = verification;
    const { id: credentialID, publicKey: credentialPublicKey, counter } = registrationInfo!.credential;

    const newCredential: MyCredential = {
        credentialID: credentialID,
        credentialPublicKey: credentialPublicKey,
        counter,
        transports: registrationInfo?.credential?.transports,
    };

    user.credentials.push(newCredential);
    users.set(userId, user);

    res.json({ verified: true });
});

app.post('/authenticate-biometric', async (req, res) => {
    const { userId } = req.body;
    const user = users.get(userId);

    if (!user) {
        return res.status(404).send('User not found');
    }

    const options = await generateAuthenticationOptions({
        rpID,
        allowCredentials: user.credentials.map((cred: MyCredential) => ({
            id: cred.credentialID,
            type: 'public-key',
            transports: cred.transports,
        })),
    });

    currentChallenge = options.challenge;
    res.json(options);
});

app.post('/verify-biometric-authentication', async (req, res) => {
    const { userId, assertionResponse } = req.body;
    const user = users.get(userId);

    if (!user || !currentChallenge) {
        return res.status(400).send('Invalid request');
    }

    const authCredential = user.credentials.find((cred: MyCredential) => cred.credentialID === assertionResponse.id);
    if (!authCredential) {
        return res.status(401).send('Unknown credential');
    }

    const verification = await verifyAuthenticationResponse({
        response: assertionResponse,
        expectedChallenge: currentChallenge,
        expectedOrigin: 'http://localhost:5173',
        expectedRPID: rpID,
        credential: {
            id: authCredential.credentialID,
            publicKey: authCredential.credentialPublicKey,
            counter: authCredential.counter,
            transports: authCredential.transports,
        } as WebAuthnCredential,
        requireUserVerification: true,
    });

    if (!verification.verified) {
        return res.status(401).send('Authentication failed');
    }

    // Keep authenticator counter in sync to protect against replay attacks.
    const idx = user.credentials.findIndex((cred: MyCredential) => cred.credentialID === verification.authenticationInfo.credentialID);
    if (idx >= 0) {
        user.credentials[idx].counter = verification.authenticationInfo.newCounter;
    }
    users.set(userId, user);

    res.json({ verified: true, userId: user.id });
});

app.listen(port, () => {
    console.log(`Backend server listening at http://localhost:${port}`);
});
