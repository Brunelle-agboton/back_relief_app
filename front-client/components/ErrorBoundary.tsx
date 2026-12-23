import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { makeStyles, px, useTheme } from '@/theme';

import { Sentry } from '../utils/sentry';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

const useStyles = makeStyles((theme) => ({
  content: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  badge: {
    width: px(64),
    height: px(64),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.tints.t4,
    marginBottom: theme.spacing.xs,
  },
  text: {
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
    marginTop: theme.spacing.md,
  },
}));

/**
 * Écran de repli après une erreur inattendue.
 *
 * Il est rendu hors du `ThemeProvider` (la limite d'erreur l'englobe) : il
 * reçoit donc le thème par défaut, ce qui est voulu — un écran d'erreur ne
 * doit dépendre de rien qui puisse lui-même avoir échoué.
 */
export function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <Screen centered>
      <View style={styles.content} accessibilityLiveRegion="assertive">
        <View style={styles.badge}>
          <Ionicons name="alert-circle-outline" size={px(30)} color={theme.colors.dangerDeep} />
        </View>
        <Text variant="h2" style={styles.text} accessibilityRole="header">
          Quelque chose s’est mal passé
        </Text>
        <Text variant="sub" color="muted" style={styles.text}>
          Une erreur inattendue est survenue. Elle nous a été signalée ; vous pouvez
          réessayer.
        </Text>
        <View style={styles.action}>
          <Button
            title="Réessayer"
            variant="primary"
            size="lg"
            block
            onPress={onRetry}
            testID="error-retry"
          />
        </View>
      </View>
    </Screen>
  );
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    Sentry.captureException(error, {
      extra: { componentStack: info.componentStack },
    });
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return <ErrorFallback onRetry={this.handleRetry} />;
    }

    return this.props.children;
  }
}
