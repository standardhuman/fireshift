#!/bin/bash

# Generate self-signed certificates for local HTTPS development

set -e

CERT_DIR="./certs"
DOMAIN="localhost"
DAYS=365

echo "🔐 Generating self-signed certificates for local development"
echo "=========================================================="

# Create certificate directory
mkdir -p $CERT_DIR

# Generate private key
openssl genrsa -out $CERT_DIR/localhost.key 2048

# Generate certificate signing request
openssl req -new -key $CERT_DIR/localhost.key -out $CERT_DIR/localhost.csr \
    -subj "/C=US/ST=State/L=City/O=FireShift/OU=Development/CN=$DOMAIN"

# Generate self-signed certificate
openssl x509 -req -days $DAYS -in $CERT_DIR/localhost.csr \
    -signkey $CERT_DIR/localhost.key -out $CERT_DIR/localhost.crt

# Generate combined PEM file
cat $CERT_DIR/localhost.crt $CERT_DIR/localhost.key > $CERT_DIR/localhost.pem

# Clean up CSR
rm $CERT_DIR/localhost.csr

echo ""
echo "✅ Certificates generated successfully!"
echo ""
echo "Files created:"
echo "  - $CERT_DIR/localhost.key (private key)"
echo "  - $CERT_DIR/localhost.crt (certificate)"
echo "  - $CERT_DIR/localhost.pem (combined)"
echo ""
echo "To use HTTPS in development, update your .env.local:"
echo "  HTTPS=true"
echo "  SSL_CRT_FILE=$CERT_DIR/localhost.crt"
echo "  SSL_KEY_FILE=$CERT_DIR/localhost.key"
echo ""
echo "Note: You may need to add the certificate to your system's trust store"
echo "      to avoid browser warnings."