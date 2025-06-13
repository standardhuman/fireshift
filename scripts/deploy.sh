#!/bin/bash

# FireShift Deployment Script
# Deploy to staging or production environments

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
ENVIRONMENT=${1:-"staging"}
VERSION=${2:-"latest"}
SKIP_TESTS=${SKIP_TESTS:-"false"}
DRY_RUN=${DRY_RUN:-"false"}

# Configuration
REGISTRY=${DOCKER_REGISTRY:-"docker.io"}
IMAGE_NAME=${IMAGE_NAME:-"fireshift/app"}
DEPLOY_HOST_STAGING=${DEPLOY_HOST_STAGING:-"staging.fireshift.app"}
DEPLOY_HOST_PRODUCTION=${DEPLOY_HOST_PRODUCTION:-"fireshift.app"}

echo -e "${BLUE}🔥 FireShift Deployment Script${NC}"
echo "================================"
echo "Environment: $ENVIRONMENT"
echo "Version: $VERSION"
echo ""

# Validate environment
if [[ "$ENVIRONMENT" != "staging" && "$ENVIRONMENT" != "production" ]]; then
    echo -e "${RED}❌ Invalid environment: $ENVIRONMENT${NC}"
    echo "Usage: $0 [staging|production] [version]"
    exit 1
fi

# Production confirmation
if [[ "$ENVIRONMENT" == "production" ]]; then
    echo -e "${YELLOW}⚠️  WARNING: Deploying to PRODUCTION${NC}"
    read -p "Are you sure? (type 'yes' to confirm): " confirm
    if [[ "$confirm" != "yes" ]]; then
        echo "Deployment cancelled"
        exit 0
    fi
fi

# Function to run command
run_command() {
    local cmd=$1
    local desc=$2
    
    echo -e "\n${YELLOW}→ ${desc}${NC}"
    if [[ "$DRY_RUN" == "true" ]]; then
        echo -e "${BLUE}[DRY RUN] Would execute: ${cmd}${NC}"
    else
        eval $cmd
    fi
}

# Pre-deployment checks
echo -e "\n${BLUE}📋 Pre-deployment Checks${NC}"
echo "========================"

# Check if git is clean
if [[ -n $(git status -s) ]]; then
    echo -e "${YELLOW}⚠️  Warning: Uncommitted changes detected${NC}"
    if [[ "$ENVIRONMENT" == "production" ]]; then
        echo -e "${RED}❌ Cannot deploy to production with uncommitted changes${NC}"
        exit 1
    fi
fi

# Run tests if not skipped
if [[ "$SKIP_TESTS" != "true" ]]; then
    run_command "./scripts/test-runner.sh all" "Running all tests"
    if [[ $? -ne 0 ]]; then
        echo -e "${RED}❌ Tests failed. Aborting deployment${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}⚠️  Skipping tests (SKIP_TESTS=true)${NC}"
fi

# Build phase
echo -e "\n${BLUE}🏗️  Build Phase${NC}"
echo "==============="

# Get git commit hash
GIT_COMMIT=$(git rev-parse --short HEAD)
BUILD_TAG="${VERSION}-${GIT_COMMIT}"

# Build Docker image
run_command "docker build -t ${IMAGE_NAME}:${BUILD_TAG} -t ${IMAGE_NAME}:${VERSION} --target runner ." \
    "Building Docker image"

# Tag for registry
if [[ "$REGISTRY" != "docker.io" ]]; then
    run_command "docker tag ${IMAGE_NAME}:${BUILD_TAG} ${REGISTRY}/${IMAGE_NAME}:${BUILD_TAG}" \
        "Tagging for registry"
    run_command "docker tag ${IMAGE_NAME}:${VERSION} ${REGISTRY}/${IMAGE_NAME}:${VERSION}" \
        "Tagging version for registry"
fi

# Push to registry
echo -e "\n${BLUE}📤 Push Phase${NC}"
echo "============="

if [[ "$DRY_RUN" != "true" ]]; then
    echo -e "${YELLOW}→ Pushing to registry${NC}"
    docker push ${REGISTRY}/${IMAGE_NAME}:${BUILD_TAG}
    docker push ${REGISTRY}/${IMAGE_NAME}:${VERSION}
else
    echo -e "${BLUE}[DRY RUN] Would push images to registry${NC}"
fi

# Deploy phase
echo -e "\n${BLUE}🚀 Deploy Phase${NC}"
echo "==============="

# Set deployment host
if [[ "$ENVIRONMENT" == "staging" ]]; then
    DEPLOY_HOST=$DEPLOY_HOST_STAGING
else
    DEPLOY_HOST=$DEPLOY_HOST_PRODUCTION
fi

# Create deployment script
DEPLOY_SCRIPT=$(cat <<EOF
#!/bin/bash
set -e

echo "🔥 Deploying FireShift ${VERSION} to ${ENVIRONMENT}"

# Pull new image
docker pull ${REGISTRY}/${IMAGE_NAME}:${VERSION}

# Backup current deployment
docker tag ${IMAGE_NAME}:current ${IMAGE_NAME}:backup-\$(date +%Y%m%d-%H%M%S) || true

# Stop current container
docker stop fireshift-app || true
docker rm fireshift-app || true

# Start new container
docker run -d \\
    --name fireshift-app \\
    --restart unless-stopped \\
    -p 3000:3000 \\
    -v /opt/fireshift/data:/app/data \\
    -v /opt/fireshift/logs:/app/logs \\
    --env-file /opt/fireshift/.env.${ENVIRONMENT} \\
    ${REGISTRY}/${IMAGE_NAME}:${VERSION}

# Tag as current
docker tag ${REGISTRY}/${IMAGE_NAME}:${VERSION} ${IMAGE_NAME}:current

# Health check
sleep 10
if curl -f http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "✅ Deployment successful"
    # Clean up old images
    docker image prune -f
else
    echo "❌ Health check failed, rolling back"
    docker stop fireshift-app || true
    docker rm fireshift-app || true
    docker tag ${IMAGE_NAME}:backup-latest ${IMAGE_NAME}:current || true
    docker run -d \\
        --name fireshift-app \\
        --restart unless-stopped \\
        -p 3000:3000 \\
        -v /opt/fireshift/data:/app/data \\
        -v /opt/fireshift/logs:/app/logs \\
        --env-file /opt/fireshift/.env.${ENVIRONMENT} \\
        ${IMAGE_NAME}:current
    exit 1
fi
EOF
)

# Deploy via SSH
if [[ "$DRY_RUN" != "true" ]]; then
    echo -e "${YELLOW}→ Deploying to ${DEPLOY_HOST}${NC}"
    ssh ${DEPLOY_USER}@${DEPLOY_HOST} "${DEPLOY_SCRIPT}"
else
    echo -e "${BLUE}[DRY RUN] Would deploy to ${DEPLOY_HOST}${NC}"
    echo -e "${BLUE}Deployment script:${NC}"
    echo "$DEPLOY_SCRIPT"
fi

# Post-deployment
echo -e "\n${BLUE}📮 Post-deployment${NC}"
echo "=================="

# Run database migrations
if [[ "$ENVIRONMENT" == "production" && "$DRY_RUN" != "true" ]]; then
    echo -e "${YELLOW}→ Running database migrations${NC}"
    ssh ${DEPLOY_USER}@${DEPLOY_HOST} \
        "docker exec fireshift-app npx prisma migrate deploy"
fi

# Verify deployment
if [[ "$DRY_RUN" != "true" ]]; then
    echo -e "${YELLOW}→ Verifying deployment${NC}"
    sleep 5
    HEALTH_CHECK=$(curl -s https://${DEPLOY_HOST}/api/health | jq -r '.status' || echo "failed")
    
    if [[ "$HEALTH_CHECK" == "ok" ]]; then
        echo -e "${GREEN}✅ Deployment verified successfully${NC}"
    else
        echo -e "${RED}❌ Deployment verification failed${NC}"
        exit 1
    fi
fi

# Create deployment record
if [[ "$DRY_RUN" != "true" ]]; then
    DEPLOYMENT_RECORD=$(cat <<EOF
{
  "environment": "${ENVIRONMENT}",
  "version": "${VERSION}",
  "commit": "${GIT_COMMIT}",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "deployed_by": "${USER}",
  "host": "${DEPLOY_HOST}"
}
EOF
)
    echo "$DEPLOYMENT_RECORD" > "deployments/${ENVIRONMENT}-$(date +%Y%m%d-%H%M%S).json"
fi

# Summary
echo -e "\n${GREEN}🎉 Deployment Complete!${NC}"
echo "======================"
echo "Environment: $ENVIRONMENT"
echo "Version: $VERSION"
echo "Commit: $GIT_COMMIT"
echo "Host: $DEPLOY_HOST"
echo ""

# Notification (add Slack/Discord webhook here)
if [[ "$NOTIFY_WEBHOOK" ]]; then
    curl -X POST $NOTIFY_WEBHOOK \
        -H 'Content-Type: application/json' \
        -d "{\"text\":\"🔥 FireShift ${VERSION} deployed to ${ENVIRONMENT} by ${USER}\"}"
fi