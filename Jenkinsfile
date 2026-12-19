
pipeline {
    agent none

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    environment {
        DOCKERHUB_USER = 'appi47'
        IMAGE_NAME = 'nexus-production-cicd'
        DEPLOY_CONTAINER = 'nexus-production-app'
        DEPLOY_PORT = '18083'
    }

    stages {
        stage('Checkout') {
            agent { label 'node' }
            steps {
                checkout scm
                echo "Branch: ${env.BRANCH_NAME}"
                echo "Build: ${env.BUILD_NUMBER}"
            }
        }

        stage('Validate') {
            agent { label 'node' }
            steps {
                sh '''
                    test -f package.json
                    test -f app/server.js
                    test -f test/app.test.js
                    test -f Dockerfile
                    echo "Required files verified"
                '''
            }
        }

        stage('Automated Tests') {
            agent { label 'node' }
            steps {
                sh '''
                    node --version
                    npm --version
                    npm test
                '''
            }
        }

        stage('Build and Publish Image') {
            when {
                branch 'main'
            }
            agent { label 'docker-deploy' }
            steps {
                checkout scm

                withCredentials([
                    usernamePassword(
                        credentialsId: 'DOCKERHUB-CREDENTIALS',
                        usernameVariable: 'DH_USER',
                        passwordVariable: 'DH_TOKEN'
                    )
                ]) {
                    sh '''
                        set -eu

                        IMAGE="$DOCKERHUB_USER/$IMAGE_NAME"
                        TAG="$BUILD_NUMBER"

                        echo "$DH_TOKEN" | docker login \
                          --username "$DH_USER" --password-stdin

                        docker build \
                          -t "$IMAGE:$TAG" \
                          -t "$IMAGE:latest" .

                        docker image inspect "$IMAGE:$TAG" >/dev/null
                        docker push "$IMAGE:$TAG"
                        docker push "$IMAGE:latest"

                        docker logout
                    '''
                }
            }
        }

        stage('Deploy') {
            when {
                branch 'main'
            }
            agent { label 'docker-deploy' }
            steps {
                sh '''
                    set -eu

                    IMAGE="$DOCKERHUB_USER/$IMAGE_NAME"
                    NEW_IMAGE="$IMAGE:$BUILD_NUMBER"

                    docker pull "$NEW_IMAGE"

                    PREVIOUS_IMAGE=""
                    if docker inspect "$DEPLOY_CONTAINER" >/dev/null 2>&1; then
                        PREVIOUS_IMAGE=$(docker inspect \
                          --format '{{.Config.Image}}' "$DEPLOY_CONTAINER")
                    fi

                    docker rm -f "$DEPLOY_CONTAINER" 2>/dev/null || true

                    docker run -d \
                      --name "$DEPLOY_CONTAINER" \
                      --restart unless-stopped \
                      -p "$DEPLOY_PORT:3000" \
                      -e APP_VERSION="$BUILD_NUMBER" \
                      "$NEW_IMAGE"

                    HEALTHY=0

                    for i in $(seq 1 15); do
                        if docker exec "$DEPLOY_CONTAINER" \
                          node -e "require('http').get('http://127.0.0.1:3000/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
                        then
                            HEALTHY=1
                            break
                        fi
                        sleep 2
                    done

                    if [ "$HEALTHY" -ne 1 ]; then
                        echo "Deployment health check failed"
                        docker rm -f "$DEPLOY_CONTAINER" || true

                        if [ -n "$PREVIOUS_IMAGE" ]; then
                            docker run -d \
                              --name "$DEPLOY_CONTAINER" \
                              --restart unless-stopped \
                              -p "$DEPLOY_PORT:3000" \
                              "$PREVIOUS_IMAGE"
                        fi

                        exit 1
                    fi

                    echo "Deployment successful: $NEW_IMAGE"
                '''
            }
        }

        stage('Final Verification') {
            when {
                branch 'main'
            }
            agent { label 'docker-deploy' }
            steps {
                sh '''
                    set -eu
                    curl --fail http://127.0.0.1:18083/health
                    curl --fail http://127.0.0.1:18083/
                    docker ps --filter "name=$DEPLOY_CONTAINER"
                '''
            }
        }
    }

    post {
        success {
            echo 'NEXUS CI/CD completed successfully.'
        }
        failure {
            echo 'Pipeline failed. Check console output.'
        }
        always {
            echo "Build result: ${currentBuild.currentResult}"
        }
    }
}
