#!/bin/bash

# FireShift Rollback Script
# Quickly rollback to previous version

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

ENVIRONMENT=${1:-"staging"}
DEPLOY_HOST_STAGING=${DEPLOY_HOST_STAGING:-"staging.fireshift.app"}
DEPLOY_HOST_PRODUCTION=${DEPLOY_HOST_PRODUCTION:-"fireshift.app"}

echo -e "${RED}🔄 FireShift Rollback Script${NC}"
echo "============================="
echo "Environment: $ENVIRONMENT"
echo ""

# Validate environment
if [[ "$ENVIRONMENT" != "staging" && "$ENVIRONMENT" != "production" ]]; then
    echo -e "${RED}❌ Invalid environment: $ENVIRONMENT${NC}"
    echo "Usage: $0 [staging|production]"
    exit 1
fi

# Confirmation
echo -e "${YELLOW}⚠️  WARNING: This will rollback to the previous version${NC}"
read -p "Are you sure? (type 'yes' to confirm): " confirm
if [[ "$confirm" != "yes" ]]; then
    echo "Rollback cancelled"
    exit 0
fi

# Set deployment host
if [[ "$ENVIRONMENT" == "staging" ]]; then
    DEPLOY_HOST=$DEPLOY_HOST_STAGING
else
    DEPLOY_HOST=$DEPLOY_HOST_PRODUCTION
fi

# Rollback script
ROLLBACK_SCRIPT=$(cat <<'EOF'
#!/bin/bash
set -e

echo "🔄 Rolling back FireShift..."

# Get backup image
BACKUP_IMAGE=$(docker images --format "{{.Repository}}:{{.Tag}}" | grep "fireshift/app:backup-" | head -1)

if [[ -z "$BACKUP_IMAGE" ]]; then
    echo "❌ No backup image found"
    exit 1
fi

echo "→ Rolling back to: $BACKUP_IMAGE"

# Stop current container
docker stop fireshift-app || true
docker rm fireshift-app || true

# Start backup container
docker run -d \
    --name fireshift-app \
    --restart unless-stopped \
    -p 3000:3000 \
    -v /opt/fireshift/data:/app/data \
    -v /opt/fireshift/logs:/app/logs \
    --env-file /opt/fireshift/.env.${ENVIRONMENT} \
    $BACKUP_IMAGE

# Health check
sleep 10
if curl -f http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "✅ Rollback successful"
    # Tag as current
    docker tag $BACKUP_IMAGE fireshift/app:current
else
    echo "❌ Rollback failed - health check failed"
    exit 1
fi
EOF
)

# Execute rollback
echo -e "${YELLOW}→ Executing rollback on ${DEPLOY_HOST}${NC}"
ssh ${DEPLOY_USER}@${DEPLOY_HOST} "${ROLLBACK_SCRIPT}"

# Verify
echo -e "${YELLOW}→ Verifying rollback${NC}"
sleep 5
HEALTH_CHECK=$(curl -s https://${DEPLOY_HOST}/api/health | jq -r '.status' || echo "failed")

if [[ "$HEALTH_CHECK" == "ok" ]]; then
    echo -e "${GREEN}✅ Rollback completed successfully${NC}"
else
    echo -e "${RED}❌ Rollback verification failed${NC}"
    exit 1
fi