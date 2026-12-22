
pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'
    }

    stages {
        stage('Build') {
            steps {
                dir('backend') {
                    bat 'npm ci'
                    bat 'npm run'
                }
            }
        }

        stage('Test & Security') {
            steps {
                dir('backend') {
                    bat 'npm test'
                    bat 'npm audit --audit-level=high'
                }
            }
        }

        stage('Deploy') {
            steps {
                bat 'docker --version'
                bat 'docker build -t placement-portal-backend:latest ./backend'
            }
        }
    }

    post {
        success {
            echo 'Placement Portal CI/CD Pipeline completed successfully!'
        }
        failure {
            echo 'Pipeline failed. Check the Console Output.'
        }
    }
}
