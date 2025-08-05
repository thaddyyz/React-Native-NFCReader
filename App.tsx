import React, {useState, useEffect} from 'react';
import {View, Text, Button, StyleSheet, ScrollView} from 'react-native';
import NfcManager, {NfcTech, Ndef} from 'react-native-nfc-manager';

const NfcReader = () => {
  const [isReading, setIsReading] = useState<boolean>(false);
  const [tagContent, setTagContent] = useState<string>('No tag read yet');
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, message]);
  };

  const checkNfcSupport = async () => {
    try {
      const supported = await NfcManager.isSupported();
      if (!supported) {
        throw new Error('NFC not supported on this device');
      }
      const enabled = await NfcManager.isEnabled();
      if (!enabled) {
        throw new Error('Please enable NFC in settings');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMsg);
      addLog(`Error: ${errorMsg}`);
      throw err;
    }
  };

  const readNdef = async () => {
    try {
      await checkNfcSupport();
      setIsReading(true);
      setError(null);
      addLog('Starting NFC read...');

      await NfcManager.requestTechnology(NfcTech.Ndef);
      const tag = await NfcManager.getTag();
      addLog('Tag read: ' + JSON.stringify(tag));

      if (tag != null) {
        const payload = tag.ndefMessage[0].payload;
        const text = Ndef.text.decodePayload(new Uint8Array(payload));
        setTagContent(text);
        addLog(`Decoded content: ${text}`);
      // } else if (tag?.ndefMessage && tag.ndefMessage.length > 0) {
      //   const payload = tag.ndefMessage[0].payload;
      //   const text = Ndef.text.decodePayload(new Uint8Array(payload));
      //   setTagContent(text);
      //   addLog(`Decoded content: ${text}`);
      } else {
        setTagContent('No NDEF message found');
        addLog('No NDEF message found');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMsg);
      addLog(`Error: ${errorMsg}`);
    } finally {
      NfcManager.cancelTechnologyRequest().catch(() => {});
      setIsReading(false);
    }
  };

  const toggleReading = async () => {
    if (isReading) {
      try {
        await NfcManager.cancelTechnologyRequest();
        addLog('NFC reading stopped');
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMsg);
        addLog(`Error stopping: ${errorMsg}`);
      }
      setIsReading(false);
    } else {
      readNdef();
    }
  };

  useEffect(() => {
    NfcManager.start();

    return () => {
      NfcManager.cancelTechnologyRequest().catch(() => {});
      // NfcManager.stop(); 
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>NFC Reader</Text>
      
      <Button
        title={isReading ? 'Stop Reading' : 'Start Reading'}
        onPress={toggleReading}
        disabled={!!error}
      />

      <View style={styles.tagContainer}>
        <Text style={styles.tagTitle}>Tag Content:</Text>
        <Text style={styles.tagContent}>{tagContent}</Text>
      </View>

      {error && <Text style={styles.error}>Error: {error}</Text>}

      <ScrollView style={styles.logContainer}>
        <Text style={styles.logTitle}>Logs:</Text>
        {logs.map((log, index) => (
          <Text key={index} style={styles.logText}>
            {log}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  tagContainer: {
    marginVertical: 20,
    padding: 15,
    backgroundColor: '#e3f2fd',
    borderRadius: 5,
  },
  tagTitle: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
  tagContent: {
    fontSize: 16,
  },
  error: {
    color: 'red',
    marginVertical: 10,
  },
  logContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 5,
    maxHeight: '40%',
  },
  logTitle: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
  logText: {
    marginBottom: 3,
  },
});

export default NfcReader;