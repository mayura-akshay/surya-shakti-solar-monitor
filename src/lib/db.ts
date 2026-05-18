import { DailyLog, UserProfile } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, onSnapshot, deleteDoc } from 'firebase/firestore';

/**
 * Accesses Firebase Firestore for DailyLog storage using users/{userId}/logs.
 */
class SolarDatabaseDAO {
  
  async deleteUserData(userId: string): Promise<void> {
    try {
      const logsRef = collection(db, 'users', userId, 'logs');
      const snapshot = await getDocs(query(logsRef));
      const deletePromises = snapshot.docs.map(docSnapshot => deleteDoc(doc(db, 'users', userId, 'logs', docSnapshot.id)));
      await Promise.all(deletePromises);
      
      const userRef = doc(db, 'users', userId);
      await deleteDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${userId}`);
    }
  }

  async updateUserProfile(userId: string, data: UserProfile): Promise<void> {
    try {
      const userRef = doc(db, 'users', userId);
      await setDoc(userRef, data); // must rewrite all fields to satisfy firestore rules size == 4
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
    }
  }

  subscribeToUserProfile(userId: string, callback: (data: UserProfile | null) => void): () => void {
    const userRef = doc(db, 'users', userId);
    return onSnapshot(userRef, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as UserProfile);
      } else {
        callback(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${userId}`);
    });
  }

  async insertLog(userId: string, log: DailyLog): Promise<void> {
    console.log(`dbDao: Inserting log for user ${userId}, date ${log.date}`);
    try {
      const logRef = doc(db, 'users', userId, 'logs', log.date); // Using date as id for convenience
      await setDoc(logRef, log);
      console.log(`dbDao: Successfully inserted log for ${log.date}`);
    } catch (error) {
      console.error(`dbDao: Failed to insert log for ${log.date}:`, error);
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/logs/${log.date}`);
    }
  }

  subscribeToLogs(userId: string, callback: (logs: DailyLog[]) => void): () => void {
    console.log("dbDao: Setting up snapshot listener for users/" + userId + "/logs");
    const logsRef = collection(db, 'users', userId, 'logs');
    return onSnapshot(query(logsRef), (snapshot) => {
      console.log("dbDao: Snapshot update received for logs. Count:", snapshot.size, "From cache:", snapshot.metadata.fromCache);
      const logs = snapshot.docs.map(doc => {
        const data = doc.data();
        // console.log("Doc data:", doc.id, JSON.stringify(data));
        return data as DailyLog;
      });
      callback(logs);
    }, (error) => {
      console.error("dbDao: Snapshot listener error for logs:", error.message, "Code:", (error as any).code);
      handleFirestoreError(error, OperationType.LIST, `users/${userId}/logs`);
    });
  }

  async getAllLogs(userId: string): Promise<DailyLog[]> {
    try {
      const logsRef = collection(db, 'users', userId, 'logs');
      const snapshot = await getDocs(query(logsRef));
      return snapshot.docs.map(doc => doc.data() as DailyLog);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${userId}/logs`);
      return [];
    }
  }

  async getLogByDate(userId: string, date: string): Promise<DailyLog | null> {
    try {
      const logRef = doc(db, 'users', userId, 'logs', date);
      const snapshot = await getDoc(logRef);
      if (snapshot.exists()) {
        return snapshot.data() as DailyLog;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${userId}/logs/${date}`);
      return null;
    }
  }
}

export const dbDao = new SolarDatabaseDAO();
