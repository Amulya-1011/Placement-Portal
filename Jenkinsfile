
pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'
    }

    stages {
        stage('Build') {
            steps {
                checkout scm

                dir('backend') {
                    sh 'npm ci'
                }

                sh 'docker build -t placement-portal-backend:${BUILD_NUMBER} ./backend'
            }
        }

        stage('Test & Security') {
            steps {
                dir('backend') {
                    sh 'npm test'
                    sh 'npm audit --audit-level=high'
                }
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deployment stage is ready.'
                echo 'Docker image built: placement-portal-backend:${BUILD_NUMBER}'
            }
        }
    }

    post {
        success {
            echo 'Three-stage CI/CD pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Check the Console Output.'
        }
    }
}
