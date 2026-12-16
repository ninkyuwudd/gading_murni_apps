/* eslint-disable react-native/no-inline-styles */
import React, {useCallback, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import moment from 'moment';
import {RootState} from '../../../store/store';
import {UserType} from '../../../@types/auth';
import {FONTS_FAMILIES} from '../../../constants/theme';
import {Button} from '../../../components';
import {navigationRef} from '../../../navigations/navigationService';
import {
  errorMessage,
  getMachineHistory,
  getMachineLabelLink,
  MachineHistoryItem,
  ScannedMachine,
} from '../../../api/services/QrServices';

const HEAD = '#081A4A';
const MUTED = '#5B6B7C';
const BORDER = '#E6EBF1';

const formatDate = (value?: string | null) =>
  value && moment(value).isValid() ? moment(value).format('DD-MM-YYYY') : '-';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Menunggu',
  accepted: 'Diterima',
  on_going: 'Outstanding',
  on_process: 'Proses Perbaikan',
  waiting_approval: 'Persetujuan Customer',
  finish: 'Selesai',
};

const Row = ({label, value}: {label: string; value?: string | null}) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{value || '-'}</Text>
  </View>
);

/**
 * One machine unit after scanning its QR: details, owner (staff only) and the
 * service history ("rekam medis"). Customers can report a fault from here.
 */
const MachineInfoScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const machineId: string = route.params?.machineId;
  const userType = useSelector((state: RootState) => state.user.userType);
  const isCustomer = userType === UserType.CUSTOMER;
  const [machine, setMachine] = useState<ScannedMachine | null>(null);
  const [services, setServices] = useState<MachineHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [labelLoading, setLabelLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMachineHistory(machineId);
      setMachine(data.machine);
      setServices(data.services);
    } catch (error) {
      Alert.alert('Mesin', errorMessage(error, 'Data mesin gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [machineId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const reportFault = () => {
    navigationRef.navigate('CustomerHome', {
      state: {
        routes: [
          {
            name: 'ServiceTab',
            state: {
              routes: [
                {name: 'Service'},
                {name: 'SubmitServiceSchedule', params: {machineId}},
              ],
            },
          },
        ],
      },
    } as never);
  };

  const printLabel = async () => {
    setLabelLoading(true);
    try {
      const url = await getMachineLabelLink(machineId);
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Label QR', errorMessage(error, 'Link label gagal dibuat.'));
    } finally {
      setLabelLoading(false);
    }
  };

  if (loading && !machine) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator size="large" color="#1299DA" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{padding: 20, gap: 16}}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      {machine && (
        <View style={styles.card}>
          <View style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
            {machine.image ? (
              <Image source={{uri: machine.image}} style={styles.photo} />
            ) : (
              <View style={[styles.photo, {backgroundColor: '#EAF5FB'}]} />
            )}
            <View style={{flex: 1}}>
              <Text style={styles.name}>{machine.name}</Text>
              <Text style={styles.muted}>Kode barang {machine.code || '-'}</Text>
              <Text style={styles.muted}>SN {machine.serial_number || '-'}</Text>
            </View>
          </View>
          <View style={{marginTop: 12}}>
            {machine.owner && <Row label="Pemilik" value={machine.owner.name} />}
            {machine.owner && <Row label="No. HP" value={machine.owner.mobile_number} />}
            {machine.owner && <Row label="Alamat" value={machine.owner.address} />}
            <Row label="Tanggal beli" value={formatDate(machine.purchased_date)} />
            <Row label="Servis terakhir" value={formatDate(machine.last_service_at)} />
            <Row label="Total servis" value={`${machine.service_count} kali`} />
          </View>
        </View>
      )}

      {isCustomer && machine && (
        <View style={{gap: 12}}>
          <Button title="Lapor Kerusakan" onPress={reportFault} />
          <Button
            title="Cetak Label QR"
            outline
            loading={labelLoading}
            disabled={labelLoading}
            onPress={printLabel}
          />
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.section}>
          {isCustomer ? 'Rekam Medis' : 'Riwayat Servis'} ({services.length})
        </Text>
        {services.length === 0 && (
          <Text style={[styles.muted, {marginTop: 8}]}>Belum ada riwayat servis.</Text>
        )}
        {services.map((item, index) => (
          <View
            key={item.service_id}
            style={[styles.history, index > 0 && {borderTopWidth: 1, borderTopColor: BORDER}]}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
              <Text style={styles.historyDate}>{formatDate(item.date)}</Text>
              <Text style={styles.muted}>No. {item.booking_code}</Text>
            </View>
            <Text style={styles.muted}>
              {STATUS_LABELS[item.status] ?? item.status}
              {item.technician_name ? ` · Teknisi ${item.technician_name}` : ''}
            </Text>
            {item.problem ? (
              <Text style={styles.body}>
                <Text style={styles.bold}>Keluhan: </Text>
                {item.problem}
              </Text>
            ) : null}
            {item.description ? (
              <Text style={styles.body}>
                <Text style={styles.bold}>Catatan: </Text>
                {item.description}
              </Text>
            ) : null}
            {item.items.length > 0 && (
              <Text style={styles.body}>
                <Text style={styles.bold}>Tindakan & sparepart: </Text>
                {item.items
                  .map(i => `${i.name}${i.amount > 1 ? ` (${i.amount})` : ''}`)
                  .join(', ')}
              </Text>
            )}
          </View>
        ))}
      </View>

      {!isCustomer && (
        <Button
          title="Scan Mesin Lain"
          outline
          onPress={() => navigation.replace('QrScanner', {mode: 'machine'})}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F5F8FB'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 16},
  photo: {width: 64, height: 64, borderRadius: 12},
  name: {fontFamily: FONTS_FAMILIES.bold, fontSize: 17, color: HEAD},
  muted: {fontFamily: FONTS_FAMILIES.regular, fontSize: 13, color: MUTED},
  row: {flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: BORDER},
  rowLabel: {fontFamily: FONTS_FAMILIES.regular, fontSize: 14, color: MUTED},
  rowValue: {fontFamily: FONTS_FAMILIES.semiBold, fontSize: 14, color: HEAD, flexShrink: 1, textAlign: 'right'},
  section: {fontFamily: FONTS_FAMILIES.bold, fontSize: 16, color: HEAD},
  history: {paddingVertical: 12, gap: 4},
  historyDate: {fontFamily: FONTS_FAMILIES.bold, fontSize: 14, color: HEAD},
  body: {fontFamily: FONTS_FAMILIES.regular, fontSize: 14, color: '#31393F', lineHeight: 20},
  bold: {fontFamily: FONTS_FAMILIES.semiBold, color: HEAD},
});

export default MachineInfoScreen;
